/**
 * Налаштування застосунку (статична збірка для GitHub Pages).
 * Усе, що тут, потрапляє у публічний JS — секретів (токен бота) тут НЕМАЄ.
 */
export const APP_CONFIG = {
  appName: 'Ритм Дня',
  ownerEmail: String(import.meta.env.VITE_OWNER_EMAIL || 'owner@rythm-day.app'),
  defaultLevel: 'B2' as const,
  targetLevelLabel: 'B2 → C1',
  timezone: 'Europe/Kyiv',
  basePath: import.meta.env.BASE_URL || './',
  telegramBotUsername: String(import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'EngHubRythm_bot'),
  defaultTelegramChatId: String(import.meta.env.VITE_TELEGRAM_CHAT_ID || '2122981574'),
  /** Адреса сайту для кнопки/посилання в Telegram (визначається автоматично). */
  webAppUrl:
    typeof window !== 'undefined'
      ? String(import.meta.env.VITE_APP_URL || window.location.origin + window.location.pathname)
      : String(import.meta.env.VITE_APP_URL || ''),
  defaultReminderTime: '20:00',
  /** Пароль входу в застосунок (лише для показу; перевіряється в браузері). */
  passcode: String(import.meta.env.VITE_APP_PASSCODE || '1234'),
  developerPasscode: String(import.meta.env.VITE_APP_PASSCODE || '1234'),
};
