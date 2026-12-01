import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth, connectOwnerGoogleAccount } from '../lib/firebase.ts';
import { apiFetch } from '../lib/api.ts';
import { APP_CONFIG } from '../config/appConfig.ts';
import { UNLOCK_KEY } from './AuthScreen.tsx';
import {
  exportLocalBackupJson,
  forceCloudSyncNow,
  getWordBaseStatus,
  hydrateLocalStoreFromCloud,
  importLocalBackupJson,
  saveCurrentWordsAsFirebaseBase,
} from '../lib/localStore.ts';
import {
  DEFAULT_REMINDER_SETTINGS,
  fireBrowserNotification,
  getBrowserNotificationStatus,
  requestBrowserNotificationPermission,
} from '../lib/notifications.ts';
import { PWAInstallButton } from '../hooks/usePWAInstall.tsx';
import type { DashboardResponse, ReminderSettings, ScheduleItem } from '../types/app.ts';
import { Bell, Cloud, CloudOff, Download, LogOut, RefreshCw, Upload } from 'lucide-react';

interface SettingsViewProps {
  dashboard: DashboardResponse;
  onRefresh: () => void;
  onSignOut?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  dashboard,
  onRefresh,
  onSignOut,
}) => {
  const [accent, setAccent] = useState<'US' | 'UK'>(dashboard.user.accent);
  const [schedule, setSchedule] = useState<ScheduleItem[]>(dashboard.user.scheduleJson || []);
  const [retention, setRetention] = useState(
    dashboard.user.adaptiveSettingsJson?.requestRetention ?? 0.9
  );
  const [reminders, setReminders] = useState<ReminderSettings>(
    dashboard.user.reminderSettingsJson || DEFAULT_REMINDER_SETTINGS
  );
  const [notifPerm, setNotifPerm] = useState<'unsupported' | NotificationPermission>(() =>
    getBrowserNotificationStatus()
  );
  const [reminderTestMsg, setReminderTestMsg] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Firebase Cloud Sync
  const [cloudUser, setCloudUser] = useState<User | null>(() => auth.currentUser);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudMsg, setCloudMsg] = useState<string | null>(null);
  const [baseStatus, setBaseStatus] = useState(() => getWordBaseStatus());

  const [importMsg, setImportMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setCloudUser(u);
    });
    return () => unsub();
  }, []);

  const handleSavePrefs = async () => {
    setSaveMessage(null);
    await apiFetch('/api/me', {
      method: 'PATCH',
      body: JSON.stringify({
        accent,
        scheduleJson: schedule,
        reminderSettingsJson: reminders,
        adaptiveSettingsJson: {
          ...(dashboard.user.adaptiveSettingsJson || {
            highAccuracyNewLimit: 9,
            midAccuracyNewLimit: 6,
            pauseQueueThreshold: 60,
          }),
          requestRetention: retention,
        },
      }),
    });
    setSaveMessage('Налаштування та сповіщення збережено ✓');
    onRefresh();
  };

  const handleRequestBrowserNotif = async () => {
    const res = await requestBrowserNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') {
      fireBrowserNotification(
        'Ритм Дня — сповіщення увімкнено',
        'Нагадування про англійську, розклад і дедлайни працюватимуть автоматично.'
      );
      setReminderTestMsg('Дозвіл надано! Тестове сповіщення надіслано ✓');
    } else if (res === 'denied') {
      setReminderTestMsg(
        'Браузер заблокував сповіщення. Можна дозволити в налаштуваннях сайту, а банери в додатку працюватимуть усе одно.'
      );
    }
  };

  const handleTestReminder = async () => {
    setReminderTestMsg(null);
    if (notifPerm === 'default') {
      await handleRequestBrowserNotif();
      return;
    }
    if (notifPerm === 'granted') {
      fireBrowserNotification(
        'Ритм Дня: час практики',
        `До повторення: ${dashboard.dueCardsCount} карток · Дедлайнів сьогодні: ${(dashboard.tasks || []).filter((t) => !t.completed && t.scheduledDate === dashboard.today).length}.`
      );
      setReminderTestMsg('Тестове push-сповіщення надіслано ✓');
    } else {
      setReminderTestMsg(
        'Push-сповіщення браузера недоступні або вимкнені, але банери нагадувань у додатку активні.'
      );
    }
  };

  const handleConnectCloud = async () => {
    setCloudBusy(true);
    setCloudMsg(null);
    try {
      const user = await connectOwnerGoogleAccount();
      await hydrateLocalStoreFromCloud(user);
      setCloudMsg(`Хмару Firebase підключено (${user.email}) ✓`);
      onRefresh();
    } catch (err: unknown) {
      setCloudMsg(err instanceof Error ? err.message : 'Не вдалося підключити Firebase');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSyncNow = async () => {
    setCloudBusy(true);
    setCloudMsg(null);
    try {
      await forceCloudSyncNow();
      setBaseStatus(getWordBaseStatus());
      setCloudMsg('Усі слова, правила та прогрес синхронізовано з Firebase ✓');
      onRefresh();
    } catch (err: unknown) {
      setCloudMsg(err instanceof Error ? err.message : 'Помилка синхронізації');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSaveAsBase = async () => {
    setCloudBusy(true);
    setCloudMsg(null);
    try {
      const res = await saveCurrentWordsAsFirebaseBase();
      setBaseStatus(getWordBaseStatus());
      setCloudMsg(`Зафіксовано ${res.count} слів у Firebase як основну базу ✓`);
      onRefresh();
    } catch (err: unknown) {
      setCloudMsg(err instanceof Error ? err.message : 'Не вдалося зафіксувати базу у Firebase');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleDisconnectCloud = async () => {
    setCloudBusy(true);
    setCloudMsg(null);
    try {
      await signOut(auth);
      setCloudMsg('Хмарну синхронізацію вимкнено (дані збережено локально).');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleDownloadBackup = () => {
    const jsonText = exportLocalBackupJson();
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rytm-dnya-backup-${dashboard.today}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportLocalBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importLocalBackupJson(text);
      setImportMsg('Резервну копію імпортовано ✓');
      onRefresh();
    } catch {
      setImportMsg('Не вдалося прочитати JSON-файл резервної копії.');
    }
  };

  const handleLockApp = () => {
    try {
      window.localStorage.removeItem(UNLOCK_KEY);
    } catch {
      // ignore
    }
    onSignOut?.();
  };

  const isOwnerCloudConnected =
    Boolean(cloudUser) &&
    (cloudUser?.email || '').trim().toLowerCase() === APP_CONFIG.ownerEmail.toLowerCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50">
            Налаштування
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Персональна щоденна практика · Часовий пояс: {dashboard.user.timezone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PWAInstallButton />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Learning & Schedule Config */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-bold">Параметри навчання та розкладу</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Вимова за замовчуванням</label>
                <div className="flex rounded-xl bg-slate-800 p-1">
                  {(['US', 'UK'] as const).map((a) => (
                    <button
                      key={a}
                      onClick={() => setAccent(a)}
                      className={`flex-1 min-h-[36px] rounded-lg text-xs font-semibold ${
                        accent === a
                          ? 'bg-slate-900 text-slate-100'
                          : 'text-slate-400'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Ціль запам’ятовування FSRS: {Math.round(retention * 100)}%
                </label>
                <input
                  type="range"
                  min={0.8}
                  max={0.95}
                  step={0.01}
                  value={retention}
                  onChange={(e) => setRetention(Number(e.target.value))}
                  className="w-full mt-2"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-400">Години щоденного розкладу</p>
              {schedule.map((item, idx) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="time"
                    value={item.time}
                    onChange={(e) => {
                      const next = [...schedule];
                      next[idx] = { ...item, time: e.target.value };
                      setSchedule(next);
                    }}
                    className="col-span-4 sm:col-span-3 min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs tabular-nums"
                  />
                  <input
                    value={item.title}
                    onChange={(e) => {
                      const next = [...schedule];
                      next[idx] = { ...item, title: e.target.value };
                      setSchedule(next);
                    }}
                    className="col-span-8 sm:col-span-6 min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs"
                  />
                  <input
                    value={item.duration}
                    onChange={(e) => {
                      const next = [...schedule];
                      next[idx] = { ...item, duration: e.target.value };
                      setSchedule(next);
                    }}
                    className="col-span-12 sm:col-span-3 min-h-[40px] rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleSavePrefs}
                className="min-h-[44px] rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Зберегти налаштування
              </button>
              {saveMessage && (
                <span className="text-xs font-medium text-emerald-400">
                  {saveMessage}
                </span>
              )}
            </div>
          </div>

          {/* Study & Deadline Reminders Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-emerald-400" />
                <h2 className="text-base font-bold text-slate-100">
                  Сповіщення та нагадування
                </h2>
              </div>
              <span className="text-xs text-slate-400">
                Браузер:{' '}
                <strong className="text-slate-200">
                  {notifPerm === 'granted'
                    ? 'дозволено'
                    : notifPerm === 'denied'
                      ? 'заблоковано'
                      : notifPerm === 'unsupported'
                        ? 'лише банери в додатку'
                        : 'очікує дозволу'}
                </strong>
              </span>
            </div>

            <div className="space-y-3 text-sm">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-slate-200">Увімкнути нагадування про навчання й дедлайни</span>
                <input
                  type="checkbox"
                  checked={reminders.enabled}
                  onChange={(e) =>
                    setReminders((r) => ({ ...r, enabled: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-emerald-600"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-slate-200">Push-сповіщення у браузері / PWA</span>
                <input
                  type="checkbox"
                  checked={reminders.browserNotifications}
                  onChange={(e) =>
                    setReminders((r) => ({ ...r, browserNotifications: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-emerald-600"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-slate-200">
                  Вечірнє нагадування (після 18:00), якщо лишились слова до повторення
                </span>
                <input
                  type="checkbox"
                  checked={reminders.missedReviewAlert}
                  onChange={(e) =>
                    setReminders((r) => ({ ...r, missedReviewAlert: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-emerald-600"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Щоденний час нагадування про англійську
                </label>
                <input
                  type="time"
                  value={reminders.studyTime}
                  onChange={(e) =>
                    setReminders((r) => ({ ...r, studyTime: e.target.value || '09:00' }))
                  }
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Нагадувати до дедлайну завдання за
                </label>
                <select
                  value={reminders.taskLeadMinutes}
                  onChange={(e) =>
                    setReminders((r) => ({ ...r, taskLeadMinutes: Number(e.target.value) || 30 }))
                  }
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                >
                  <option value={15}>15 хвилин</option>
                  <option value={30}>30 хвилин</option>
                  <option value={60}>1 годину</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
                <button
                  type="button"
                  onClick={() => void handleRequestBrowserNotif()}
                  className="min-h-[40px] rounded-xl border border-emerald-700/70 bg-emerald-950/30 px-3.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/60"
                >
                  Дозволити push-сповіщення
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleTestReminder()}
                className="min-h-[40px] rounded-xl border border-slate-700 px-3.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                Перевірити сповіщення
              </button>
              <button
                type="button"
                onClick={handleSavePrefs}
                className="min-h-[40px] rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-600"
              >
                Зберегти нагадування
              </button>
            </div>

            {reminderTestMsg && (
              <p className="text-xs font-medium text-emerald-400">{reminderTestMsg}</p>
            )}
          </div>
        </div>

        {/* Firebase Cloud Sync + Backup + Lock */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              {isOwnerCloudConnected ? (
                <Cloud className="h-4 w-4 text-emerald-400" />
              ) : (
                <CloudOff className="h-4 w-4 text-amber-400" />
              )}
              <h2 className="text-base font-bold">Хмарна база даних (Firebase)</h2>
            </div>

            <p className="text-xs leading-relaxed text-slate-300">
              {isOwnerCloudConnected
                ? `Підключено до акаунта ${cloudUser?.email}. Усі слова, фідбеки, правила й прогрес автоматично зберігаються у Firestore.`
                : `База Firebase вже налаштована автоматично — нічого вводити вручну не потрібно. Натисни кнопку нижче, щоб підтвердити вхід у Google (${APP_CONFIG.ownerEmail}) і зберегти всі слова та прогрес у хмарі.`}
            </p>

            {isOwnerCloudConnected ? (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={() => void handleSyncNow()}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
                  >
                    <RefreshCw className="h-4 w-4" />
                    {cloudBusy ? 'Синхронізація...' : 'Синхронізувати зараз'}
                  </button>
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={() => void handleDisconnectCloud()}
                    className="min-h-[44px] rounded-xl border border-slate-700 px-3.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
                  >
                    Відключити
                  </button>
                </div>
                <button
                  type="button"
                  disabled={cloudBusy || baseStatus.wordsCount === 0}
                  onClick={() => void handleSaveAsBase()}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-700/70 bg-emerald-950/30 px-4 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/60 disabled:opacity-60"
                >
                  <Cloud className="h-4 w-4" />
                  {`Зафіксувати ${baseStatus.wordsCount} слів як базу в Firebase`}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={() => void handleConnectCloud()}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
                >
                  <Cloud className="h-4 w-4" />
                  {cloudBusy ? 'Підключення...' : 'Підключити хмару та синхронізувати'}
                </button>
                <button
                  type="button"
                  disabled={cloudBusy || baseStatus.wordsCount === 0}
                  onClick={() => void handleSaveAsBase()}
                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 text-xs font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-60"
                >
                  {cloudBusy
                    ? 'Збереження у Firebase...'
                    : `Зафіксувати поточні ${baseStatus.wordsCount} слів як базу`}
                </button>
              </div>
            )}

            {cloudMsg && (
              <p className="text-xs font-medium text-emerald-400">{cloudMsg}</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
            <h2 className="text-base font-bold">Резервна копія та блокування</h2>
            <button
              onClick={handleDownloadBackup}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 text-sm font-medium hover:bg-slate-800"
            >
              <Download className="h-4 w-4" />
              Завантажити повну копію (JSON)
            </button>

            <label className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 text-sm font-medium hover:bg-slate-800 cursor-pointer">
              <Upload className="h-4 w-4" />
              Імпортувати копію у локальне сховище
              <input
                type="file"
                accept="application/json"
                onChange={handleImportLocalBackup}
                className="sr-only"
              />
            </label>
            {importMsg && (
              <p className="text-xs font-medium text-emerald-400">
                {importMsg}
              </p>
            )}

            <button
              onClick={handleLockApp}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-rose-900 text-sm font-medium text-rose-400 hover:bg-rose-950/40"
            >
              <LogOut className="h-4 w-4" />
              Заблокувати додаток (вихід)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
