#!/usr/bin/env node
/**
 * Telegram-міст для «Ритм Дня» (запускається в GitHub Actions за розкладом).
 *
 *  1. Забирає нові повідомлення/файли з бота й кладе їх у Firestore (users/{uid}/telegramInbox) —
 *     застосунок сам опрацює їх при наступному відкритті.
 *  2. Надсилає в Telegram усе, що застосунок поставив у чергу (users/{uid}/telegramOutbox).
 *  3. Щодня о заданому часі (Київ) надсилає розклад і дедлайни.
 *
 * Токен бота береться ЛИШЕ зі змінної середовища TELEGRAM_BOT_TOKEN (GitHub Secret).
 */
import { readFileSync } from 'node:fs';

const readJson = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const fbConfig = readJson('../firebase-applet-config.json');
const owner = readJson('../owner-account.json');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = String(process.env.TELEGRAM_CHAT_ID || '2122981574');
const APP_URL = process.env.APP_URL || '';
const DB_ID = process.env.VITE_FIRESTORE_DB_ID ?? fbConfig.firestoreDatabaseId ?? '(default)';

if (!TOKEN) {
  console.error('TELEGRAM_BOT_TOKEN не задано (додай його в Settings → Secrets → Actions).');
  process.exit(1);
}

const TG = `https://api.telegram.org/bot${TOKEN}`;
const FS = `https://firestore.googleapis.com/v1/projects/${fbConfig.projectId}/databases/${encodeURIComponent(DB_ID)}/documents`;

/* ───────── Telegram ───────── */
async function tg(method, params = {}) {
  const res = await fetch(`${TG}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Telegram ${method}: ${data.description || res.status}`);
  return data.result;
}

async function sendText(text) {
  const chunks = [];
  for (let i = 0; i < text.length; i += 3900) chunks.push(text.slice(i, i + 3900));
  for (const chunk of chunks.length ? chunks : ['…']) {
    await tg('sendMessage', {
      chat_id: CHAT_ID,
      text: chunk,
      ...(APP_URL
        ? { reply_markup: { inline_keyboard: [[{ text: '🌐 Відкрити сайт', url: APP_URL }]] } }
        : {}),
    });
  }
}

async function downloadTextFile(fileId) {
  const file = await tg('getFile', { file_id: fileId });
  if (!file.file_path || (file.file_size ?? 0) > 500_000) return '';
  const res = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${file.file_path}`);
  return res.ok ? await res.text() : '';
}

/* ───────── Firestore REST ───────── */
let idToken = '';
let uid = '';

async function signIn() {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${fbConfig.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: owner.email, password: owner.password, returnSecureToken: true }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `Вхід у Firebase не вдався (${data?.error?.message}). Спершу відкрий сайт і введи пароль, щоб створився акаунт власника.`
    );
  }
  idToken = data.idToken;
  uid = data.localId;
}

const fsHeaders = () => ({ Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' });

function encode(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, encode(x)])) } };
}

function decode(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decode);
  if ('mapValue' in v)
    return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, decode(x)]));
  return null;
}

async function getDocData(path) {
  const res = await fetch(`${FS}/${path}`, { headers: fsHeaders() });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore GET ${path}: ${res.status} ${await res.text()}`);
  const doc = await res.json();
  return decode({ mapValue: { fields: doc.fields || {} } });
}

async function setDocData(path, data) {
  const res = await fetch(`${FS}/${path}`, {
    method: 'PATCH',
    headers: fsHeaders(),
    body: JSON.stringify({ fields: encode(data).mapValue.fields }),
  });
  if (!res.ok) throw new Error(`Firestore PATCH ${path}: ${res.status} ${await res.text()}`);
}

async function listDocs(collectionPath) {
  const res = await fetch(`${FS}/${collectionPath}?pageSize=100`, { headers: fsHeaders() });
  if (!res.ok) throw new Error(`Firestore LIST ${collectionPath}: ${res.status} ${await res.text()}`);
  const json = await res.json();
  return (json.documents || []).map((d) => ({
    path: d.name.split('/documents/')[1],
    data: decode({ mapValue: { fields: d.fields || {} } }),
  }));
}

async function deleteDoc(path) {
  await fetch(`${FS}/${path}`, { method: 'DELETE', headers: fsHeaders() });
}

/* ───────── Дайджест ───────── */
const kyivParts = (d = new Date()) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Kyiv',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(d).map((p) => [p.type, p.value])
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
};

function buildDigest(state) {
  const now = kyivParts();
  const tomorrow = kyivParts(new Date(Date.now() + 86_400_000)).date;
  const open = (state.tasks || []).filter((t) => !t.completed);
  const fmt = (t) => `• ${t.title} — Дедлайн: ${String(t.deadlineAt || '').replace('T', ' ')}`;
  const overdue = open.filter((t) => t.scheduledDate < now.date);
  const today = open.filter((t) => t.scheduledDate === now.date);
  const next = open.filter((t) => t.scheduledDate === tomorrow);
  const plan = (state.plans || []).find((p) => p.date === now.date) || {};
  const mark = (v) => (v ? '✅' : '⬜');

  const lines = [`📅 Ритм Дня · Розклад і дедлайни (${now.date})`, ''];
  if (overdue.length) lines.push('⚠️ Прострочені дедлайни:', ...overdue.map(fmt), '');
  lines.push(
    today.length ? `📌 Сьогодні (${now.date}) ти маєш зробити:` : `📌 На сьогодні (${now.date}) відкритих завдань немає.`,
    ...today.map(fmt),
    ''
  );
  if (next.length) lines.push(`🗓 Завтра (${tomorrow}) заплановано:`, ...next.map(fmt), '');
  lines.push(
    `${mark(plan.englishDone)} Англійська  ${mark(plan.yogaDone)} Йога  ${mark(plan.debatesDone)} Дебати  ` +
      `${mark(plan.selfDevDone)} Щось нове  ${mark(plan.scriptDone)} Сценаристика`
  );
  return lines.join('\n').trim();
}

/* ───────── Основний потік ───────── */
const HELP =
  '👋 Ритм Дня\n\n' +
  '• Надішли слово: resilient - стійкий\n' +
  '• Завдання: завдання на завтра: подивитись відео до 18:00\n' +
  '• Фідбек репетитора: текст або .md/.txt файл\n' +
  '• /today — розклад і дедлайни\n\n' +
  'Бот працює через GitHub Actions: відповіді приходять із затримкою до ~10 хв, а слова й файли потрапляють у застосунок, коли ти його відкриєш.';

async function main() {
  await signIn();
  const userPath = `users/${uid}`;
  let handled = 0;

  // 1. Вхідні повідомлення → Firestore
  const updates = await tg('getUpdates', { timeout: 0, allowed_updates: ['message'] });
  let maxId = 0;
  for (const upd of updates) {
    maxId = Math.max(maxId, upd.update_id);
    const msg = upd.message;
    if (!msg || String(msg.chat?.id) !== CHAT_ID) continue; // чужих ігноруємо

    const text = (msg.text || '').trim();
    if (/^\/(start|help)\b/i.test(text)) {
      await sendText(HELP);
      continue;
    }
    if (/^\/(today|deadlines|розклад)\b/i.test(text) || /^розклад$/i.test(text)) {
      const stateDoc = await getDocData(`${userPath}/appState/main`);
      await sendText(stateDoc?.state ? buildDigest(stateDoc.state) : 'Відкрий застосунок, щоб створити дані.');
      continue;
    }

    const item = { updateId: upd.update_id, receivedAt: new Date().toISOString() };
    if (text) item.text = text;
    if (msg.caption) item.caption = msg.caption;
    if (msg.document) {
      item.fileName = msg.document.file_name || 'файл';
      const looksText = /\.(md|txt|csv)$/i.test(item.fileName) || (msg.document.mime_type || '').startsWith('text/');
      if (looksText) item.documentText = await downloadTextFile(msg.document.file_id);
    }
    if (!item.text && !item.caption && !item.documentText) continue;

    await setDocData(`${userPath}/telegramInbox/u${upd.update_id}`, item);
    handled += 1;
    await tg('sendMessage', { chat_id: CHAT_ID, text: '📥 Прийнято! Воно з’явиться в застосунку, щойно ти його відкриєш.' });
  }
  if (maxId) await tg('getUpdates', { offset: maxId + 1, timeout: 0 }); // підтвердити прочитане

  // 2. Черга відправлення
  let sent = 0;
  for (const m of await listDocs(`${userPath}/telegramOutbox`)) {
    if (m.data.text) {
      await sendText(String(m.data.text));
      sent += 1;
    }
    await deleteDoc(m.path);
  }

  // 3. Щоденне нагадування
  let digestSent = false;
  const stateDoc = await getDocData(`${userPath}/appState/main`);
  if (stateDoc?.state) {
    const reminder = stateDoc.state.telegramReminderTime || '20:00';
    const now = kyivParts();
    const meta = (await getDocData(`${userPath}/meta/telegram`)) || {};
    if (now.time >= reminder && meta.lastDigestDate !== now.date) {
      await sendText(buildDigest(stateDoc.state));
      await setDocData(`${userPath}/meta/telegram`, { lastDigestDate: now.date });
      digestSent = true;
    }
  }

  console.log(`OK · нових повідомлень: ${handled}, надіслано з черги: ${sent}, дайджест: ${digestSent ? 'так' : 'ні'}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
