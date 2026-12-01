/**
 * Налаштування застосунку.
 * Секретів і паролів акаунтів тут немає.
 */
export const APP_CONFIG = {
  appName: 'Ритм Дня',
  ownerEmail: 'demianets20@gmail.com',
  defaultLevel: 'B2' as const,
  targetLevelLabel: 'B2 → C1',
  timezone: 'Europe/Kyiv',
  basePath: import.meta.env.BASE_URL || './',
  /** Пароль входу в застосунок (єдиний власник). */
  passcode: String(import.meta.env.VITE_APP_PASSCODE || '1234'),
};
