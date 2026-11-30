# Ритм Дня

Особистий застосунок для навчання (англійська B2→C1, йога, дебати, сценаристика).
Працює як статичний сайт на **GitHub Pages**, дані синхронізуються через **Firebase Firestore**,
Telegram-бот **@EngHubRythm_bot** працює через **GitHub Actions**.
Пароль входу: **1234** (змінюється через `VITE_APP_PASSCODE`).

## Запуск на GitHub Pages — крок за кроком

1. **Репозиторій.** Створи репозиторій на GitHub (наприклад `rythm_day`) і запуш цей код у гілку `main`.
2. **Pages.** Settings → Pages → Source: **GitHub Actions**. Після першого push збірка запуститься сама,
   адреса: `https://<твій-логін>.github.io/<назва-репозиторію>/`.
3. **Firebase Authentication.** Console → Authentication → Sign-in method → увімкни **Email/Password**.
   Authentication → Settings → Authorized domains → додай `<твій-логін>.github.io`.
   (Застосунок сам створить акаунт власника при першому вході з паролем 1234.)
4. **Firestore.** Переконайся, що база існує (Firestore Database). У проєкті використовується база
   `ai-studio-rythmday-…`; якщо в тебе звичайна `(default)` — додай у Settings → Secrets and variables →
   Actions → **Variables** змінну `VITE_FIRESTORE_DB_ID` = `(default)` і прибери рядок `database` у `firebase.json`.
   Потім встав вміст `firestore.rules` у Firestore → Rules → **Publish**
   (або `npx firebase-tools deploy --only firestore:rules`).
5. **Telegram.** Settings → Secrets and variables → Actions → **New repository secret**:
   `TELEGRAM_BOT_TOKEN` = токен бота. Відкрий бота й натисни Start. Workflow «Telegram bot»
   запускається кожні ~10 хв (можна вручну: Actions → Telegram bot → Run workflow).

## Як працює бот

- Слова, завдання, фідбек (текст або .md/.txt) → бот складає їх у Firestore → застосунок опрацьовує,
  коли відкритий.
- `/today` — розклад і дедлайни; щодня о заданому в Налаштуваннях часі приходить нагадування.
- Кнопка «Надіслати розклад зараз» у Налаштуваннях ставить повідомлення в чергу, бот надсилає його при найближчому запуску.
- Бот відповідає лише у твоєму чаті (ID 2122981574).

## Безпека (важливо)

- **Токен бота ніколи не кладемо в код** — лише в GitHub Secrets. Якщо токен потрапив у чат/репозиторій —
  онови його: BotFather → `/revoke`.
- Пароль 1234 перевіряється у браузері, а вхід у Firebase використовує фіксований акаунт із `owner-account.json`.
  Це захист «для показу», а не серйозний: хто прочитає код сайту, може дістатися до даних. Для реального
  захисту заміни на Google-вхід із правилами за email.
- Firebase `apiKey` у конфігу публічний за задумом; доступ обмежують правила Firestore.

## Локально

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

`legacy-server/` — старий бекенд, не використовується.
