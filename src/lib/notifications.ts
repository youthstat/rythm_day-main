import type { DashboardResponse, ReminderSettings } from '../types/app.ts';

const FIRED_LOG_KEY = 'rytm_dnya_fired_notifications_v1';

export interface ActiveReminderAlert {
  id: string;
  title: string;
  body: string;
  track?: 'english' | 'debates' | 'self_dev' | 'screenwriting' | 'general';
  timeLabel: string;
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: true,
  browserNotifications: true,
  studyTime: '09:00',
  taskLeadMinutes: 30,
  missedReviewAlert: true,
};

export function getBrowserNotificationStatus(): 'unsupported' | NotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<'unsupported' | NotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

export function fireBrowserNotification(title: string, body: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (window.Notification.permission !== 'granted') return;
  try {
    new window.Notification(title, {
      body,
      icon: './pwa-192x192.png',
      badge: './pwa-192x192.png',
      tag: `rytm-dnya-${title.slice(0, 24)}`,
    });
  } catch {
    // Some mobile browsers require ServiceWorkerRegistration.showNotification
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          reg.showNotification(title, { body, icon: './pwa-192x192.png' }).catch(() => {});
        })
        .catch(() => {});
    }
  }
}

function getKyivNowParts(): { date: string; timeHHMM: string; totalMinutes: number } {
  const now = new Date();
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Kyiv',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const timeHHMM = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Kyiv',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
  const [hh, mm] = timeHHMM.split(':').map(Number);
  return {
    date,
    timeHHMM,
    totalMinutes: (hh || 0) * 60 + (mm || 0),
  };
}

function parseMinutes(hhmm: string): number | null {
  const m = hhmm.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function getFiredLog(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(FIRED_LOG_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function markFired(key: string, date: string) {
  if (typeof window === 'undefined') return;
  try {
    const prev = getFiredLog();
    // Clean old days
    const cleaned: Record<string, string> = {};
    for (const [k, d] of Object.entries(prev)) {
      if (d === date) cleaned[k] = d;
    }
    cleaned[key] = date;
    window.localStorage.setItem(FIRED_LOG_KEY, JSON.stringify(cleaned));
  } catch {
    // ignore storage limits
  }
}

export function evaluateDueReminders(dashboard: DashboardResponse): ActiveReminderAlert[] {
  const settings = dashboard.user.reminderSettingsJson || DEFAULT_REMINDER_SETTINGS;
  if (!settings.enabled) return [];

  const { date, timeHHMM, totalMinutes } = getKyivNowParts();
  const firedLog = getFiredLog();
  const alerts: ActiveReminderAlert[] = [];

  const maybeAdd = (alert: ActiveReminderAlert, uniqueKey: string) => {
    if (firedLog[uniqueKey] === date) return;
    markFired(uniqueKey, date);
    alerts.push(alert);
    if (settings.browserNotifications) {
      fireBrowserNotification(alert.title, alert.body);
    }
  };

  // 1) Configured daily English / study reminder time (within 0..45 min window after set time)
  const studyMin = parseMinutes(settings.studyTime || '09:00');
  if (
    studyMin !== null &&
    !dashboard.todayPlan.englishDone &&
    totalMinutes >= studyMin &&
    totalMinutes <= studyMin + 45
  ) {
    maybeAdd(
      {
        id: `study-${date}`,
        title: 'Час англійської та повторення слів',
        body: `До повторення: ${dashboard.dueCardsCount} карток · Слів із пріоритетом: ${dashboard.reviewWordsCount}.`,
        track: 'english',
        timeLabel: timeHHMM,
      },
      `study:${settings.studyTime}`
    );
  }

  // 2) Missed review alert later in the day (if dueCardsCount > 0 and english not done)
  if (
    settings.missedReviewAlert &&
    dashboard.dueCardsCount > 0 &&
    !dashboard.todayPlan.englishDone &&
    totalMinutes >= 18 * 60
  ) {
    maybeAdd(
      {
        id: `due-evening-${date}`,
        title: 'Нагадування про повторення слів',
        body: `Залишилось ${dashboard.dueCardsCount} слів у черзі повторення на сьогодні.`,
        track: 'english',
        timeLabel: timeHHMM,
      },
      'due-evening'
    );
  }

  // 3) Daily schedule items matching current Kyiv time (+- 5 min)
  for (const item of dashboard.user.scheduleJson || []) {
    const itemMin = parseMinutes(item.time);
    if (itemMin === null) continue;
    const isTrackDone =
      (item.track === 'yoga' && dashboard.todayPlan.yogaDone) ||
      (item.track === 'english' && dashboard.todayPlan.englishDone) ||
      (item.track === 'debates' && dashboard.todayPlan.debatesDone) ||
      ((item.track === 'self_dev' || item.track === 'reading') && dashboard.todayPlan.selfDevDone) ||
      (item.track === 'screenwriting' && dashboard.todayPlan.scriptDone);

    if (!isTrackDone && totalMinutes >= itemMin && totalMinutes <= itemMin + 10) {
      const targetTrack =
        item.track === 'english' ||
        item.track === 'debates' ||
        item.track === 'self_dev' ||
        item.track === 'screenwriting'
          ? item.track
          : 'general';
      maybeAdd(
        {
          id: `sched-${item.id}-${date}`,
          title: `Розклад (${item.time}): ${item.title}`,
          body: `Заплановано ${item.duration}. Почни або відміть виконання в плані дня.`,
          track: targetTrack,
          timeLabel: item.time,
        },
        `sched:${item.id}`
      );
    }
  }

  // 4) Upcoming personal task deadlines for today
  const lead = Math.max(5, settings.taskLeadMinutes || 30);
  for (const task of dashboard.tasks || []) {
    if (task.completed || !task.deadlineAt) continue;
    const [dPart, tPart] = task.deadlineAt.split('T');
    if (dPart !== date || !tPart) continue;
    const taskMin = parseMinutes(tPart);
    if (taskMin === null) continue;
    if (totalMinutes >= taskMin - lead && totalMinutes <= taskMin + 15) {
      const targetTrack =
        task.track === 'english' ||
        task.track === 'debates' ||
        task.track === 'self_dev' ||
        task.track === 'screenwriting'
          ? task.track
          : 'general';
      maybeAdd(
        {
          id: `task-${task.id}-${date}`,
          title: `Наближається дедлайн: ${task.title}`,
          body: `Дедлайн о ${tPart.slice(0, 5)}${task.note ? ` · ${task.note}` : ''}`,
          track: targetTrack,
          timeLabel: tPart.slice(0, 5),
        },
        `task:${task.id}`
      );
    }
  }

  return alerts;
}
