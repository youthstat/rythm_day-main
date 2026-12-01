import type {
  DailyPlan,
  DashboardGamificationSummary,
  GamificationBadge,
  GamificationRewardLogItem,
  GamificationState,
  PersonalTaskItem,
  WordItem,
} from '../types/app.ts';

export interface MinimalGamificationContext {
  plans: DailyPlan[];
  words: WordItem[];
  tasks: PersonalTaskItem[];
  completedLessonIds: number[];
  grammarCompletedIdsJson?: string[] | null;
  gamification?: GamificationState;
}

export interface RewardEarnedDetail {
  titleUk: string;
  xp: number;
  sparks: number;
  kind: 'checkin' | 'completion' | 'milestone';
  badgeTitleUk?: string;
}

const LEVEL_THRESHOLDS = [
  { level: 1, minXp: 0, titleUk: 'Початок ритму' },
  { level: 2, minXp: 120, titleUk: 'Ранкова іскра' },
  { level: 3, minXp: 300, titleUk: 'Впевнений крок' },
  { level: 4, minXp: 550, titleUk: 'Тримаю фокус' },
  { level: 5, minXp: 900, titleUk: 'Майстриня слова' },
  { level: 6, minXp: 1350, titleUk: 'Сила звички' },
  { level: 7, minXp: 1900, titleUk: 'Натхненна авторка' },
  { level: 8, minXp: 2600, titleUk: 'Майстриня ритму' },
  { level: 9, minXp: 3500, titleUk: 'Віртуозка фокусу' },
  { level: 10, minXp: 4600, titleUk: 'Легенда дисципліни' },
];

const SEVEN_DAY_REWARDS = [
  { day: 1, xp: 20, sparks: 10, isGrand: false },
  { day: 2, xp: 25, sparks: 12, isGrand: false },
  { day: 3, xp: 30, sparks: 15, isGrand: false },
  { day: 4, xp: 35, sparks: 18, isGrand: false },
  { day: 5, xp: 45, sparks: 22, isGrand: false },
  { day: 6, xp: 55, sparks: 28, isGrand: false },
  { day: 7, xp: 85, sparks: 50, isGrand: true },
];

export const BADGE_CATALOG: Array<{
  id: string;
  titleUk: string;
  descriptionUk: string;
  iconKey: string;
}> = [
  {
    id: 'first_visit',
    titleUk: 'Перший вхід',
    descriptionUk: 'Розпочато щоденну частотність у мережі',
    iconKey: 'sparkles',
  },
  {
    id: 'visit_3',
    titleUk: '3 дні поспіль',
    descriptionUk: 'Три дні безперервного ритму в додатку',
    iconKey: 'flame',
  },
  {
    id: 'visit_7',
    titleUk: 'Тиждень у ритмі',
    descriptionUk: '7 днів поспіль у мережі — повний цикл нагород',
    iconKey: 'crown',
  },
  {
    id: 'visit_14',
    titleUk: 'Двотижнева звичка',
    descriptionUk: '14 днів відвідувань та регулярної практики',
    iconKey: 'compass',
  },
  {
    id: 'perfect_day',
    titleUk: 'Ідеальний день (5/5)',
    descriptionUk: 'Виконано всі 5 напрямів дня за одну добу',
    iconKey: 'trophy',
  },
  {
    id: 'words_10',
    titleUk: 'Перші 10 перемог',
    descriptionUk: '10 правильних відповідей у вправах і картках',
    iconKey: 'book',
  },
  {
    id: 'words_50',
    titleUk: 'Впевнений словник',
    descriptionUk: '50 правильних відповідей у тренажерах',
    iconKey: 'award',
  },
  {
    id: 'tasks_5',
    titleUk: 'Точність у справах',
    descriptionUk: 'Виконано 5 особистих завдань із дедлайном',
    iconKey: 'check',
  },
  {
    id: 'grammar_5',
    titleUk: 'Майстриня структури',
    descriptionUk: 'Завершено 5 граматичних модулів',
    iconKey: 'layers',
  },
];

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function createDefaultGamificationState(): GamificationState {
  return {
    visitDates: [],
    claimedCheckInDates: [],
    xp: 0,
    sparks: 0,
    awardedEventKeys: [],
    rewardLog: [],
    unlockedBadges: [],
  };
}

export function ensureGamificationState(ctx: MinimalGamificationContext): GamificationState {
  if (!ctx.gamification) {
    ctx.gamification = createDefaultGamificationState();
  }
  const g = ctx.gamification;
  if (!Array.isArray(g.visitDates)) g.visitDates = [];
  if (!Array.isArray(g.claimedCheckInDates)) g.claimedCheckInDates = [];
  if (typeof g.xp !== 'number' || !Number.isFinite(g.xp)) g.xp = 0;
  if (typeof g.sparks !== 'number' || !Number.isFinite(g.sparks)) g.sparks = 0;
  if (!Array.isArray(g.awardedEventKeys)) g.awardedEventKeys = [];
  if (!Array.isArray(g.rewardLog)) g.rewardLog = [];
  if (!Array.isArray(g.unlockedBadges)) g.unlockedBadges = [];
  return g;
}

export function computeConsecutiveStreak(dates: string[], today: string): number {
  const set = new Set(dates.filter(Boolean));
  if (set.size === 0) return 0;
  let anchor = set.has(today) ? today : shiftIsoDate(today, -1);
  if (!set.has(anchor)) return 0;
  let streak = 0;
  while (set.has(anchor)) {
    streak += 1;
    anchor = shiftIsoDate(anchor, -1);
  }
  return streak;
}

export function computeBestStreak(dates: string[]): number {
  const sorted = Array.from(new Set(dates.filter(Boolean))).sort();
  if (sorted.length === 0) return 0;
  let best = 1;
  let cur = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    if (shiftIsoDate(sorted[i - 1], 1) === sorted[i]) {
      cur += 1;
      if (cur > best) best = cur;
    } else {
      cur = 1;
    }
  }
  return best;
}

export function computeTrackConsecutiveStreak(
  plans: DailyPlan[],
  today: string,
  field: 'englishDone' | 'yogaDone' | 'debatesDone' | 'selfDevDone' | 'scriptDone'
): number {
  const doneDates = plans.filter((p) => Boolean(p[field])).map((p) => p.date);
  return computeConsecutiveStreak(doneDates, today);
}

export function getLevelInfo(xp: number): {
  level: number;
  levelTitleUk: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgressPct: number;
} {
  let current = LEVEL_THRESHOLDS[0];
  let next = LEVEL_THRESHOLDS[1];
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i += 1) {
    if (xp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] || {
        level: current.level + 1,
        minXp: current.minXp + 1200,
        titleUk: current.titleUk,
      };
    }
  }
  const span = Math.max(100, next.minXp - current.minXp);
  const xpIntoLevel = Math.max(0, xp - current.minXp);
  const levelProgressPct = Math.min(100, Math.round((xpIntoLevel / span) * 100));
  return {
    level: current.level,
    levelTitleUk: current.titleUk,
    xpIntoLevel,
    xpForNextLevel: span,
    levelProgressPct,
  };
}

function emitRewardToast(detail: RewardEarnedDetail) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  try {
    window.dispatchEvent(new CustomEvent<RewardEarnedDetail>('rytm-reward-earned', { detail }));
  } catch {
    // ignore in non-browser contexts
  }
}

export function recordDailyVisit(ctx: MinimalGamificationContext, today: string): boolean {
  const g = ensureGamificationState(ctx);
  let changed = false;
  if (!g.visitDates.includes(today)) {
    g.visitDates = Array.from(new Set([...g.visitDates, today])).sort().slice(-365);
    changed = true;
  }
  const newBadges = evaluateAndUnlockBadges(ctx, today);
  if (newBadges.length > 0) changed = true;
  return changed;
}

export function awardEventReward(
  ctx: MinimalGamificationContext,
  eventKey: string,
  today: string,
  titleUk: string,
  xp: number,
  sparks: number,
  kind: 'checkin' | 'completion' | 'milestone' = 'completion',
  silentToast = false
): RewardEarnedDetail | null {
  const g = ensureGamificationState(ctx);
  if (g.awardedEventKeys.includes(eventKey)) {
    return null;
  }
  g.awardedEventKeys = [...g.awardedEventKeys.slice(-499), eventKey];
  g.xp += xp;
  g.sparks += sparks;

  const logEntry: GamificationRewardLogItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: today,
    titleUk,
    xp,
    sparks,
    kind,
  };
  g.rewardLog = [logEntry, ...g.rewardLog].slice(0, 40);

  const newlyUnlocked = evaluateAndUnlockBadges(ctx, today);
  const detail: RewardEarnedDetail = {
    titleUk,
    xp,
    sparks,
    kind,
    badgeTitleUk: newlyUnlocked[0]?.titleUk,
  };
  if (!silentToast) {
    emitRewardToast(detail);
  }
  return detail;
}

export function claimDailyCheckInReward(
  ctx: MinimalGamificationContext,
  today: string
): {
  claimed: boolean;
  alreadyClaimed: boolean;
  xpEarned: number;
  sparksEarned: number;
  dayInCycle: number;
  unlockedBadges: GamificationBadge[];
} {
  const g = ensureGamificationState(ctx);
  if (!g.visitDates.includes(today)) {
    g.visitDates = Array.from(new Set([...g.visitDates, today])).sort().slice(-365);
  }
  if (g.claimedCheckInDates.includes(today)) {
    return {
      claimed: false,
      alreadyClaimed: true,
      xpEarned: 0,
      sparksEarned: 0,
      dayInCycle: getCurrentCycleDay(g, today),
      unlockedBadges: [],
    };
  }

  // Compute day in 7-day check-in cycle based on consecutive claimed days including today
  const tempClaimed = Array.from(new Set([...g.claimedCheckInDates, today])).sort();
  const claimStreak = computeConsecutiveStreak(tempClaimed, today);
  const dayInCycle = ((Math.max(1, claimStreak) - 1) % 7) + 1;
  const reward = SEVEN_DAY_REWARDS[dayInCycle - 1] || SEVEN_DAY_REWARDS[0];

  g.claimedCheckInDates = tempClaimed.slice(-365);
  const beforeBadges = new Set(g.unlockedBadges.map((b) => b.id));
  awardEventReward(
    ctx,
    `checkin:${today}`,
    today,
    `Щоденний вхід (День ${dayInCycle} з 7)`,
    reward.xp,
    reward.sparks,
    'checkin'
  );
  const unlockedBadges = g.unlockedBadges.filter((b) => !beforeBadges.has(b.id));

  return {
    claimed: true,
    alreadyClaimed: false,
    xpEarned: reward.xp,
    sparksEarned: reward.sparks,
    dayInCycle,
    unlockedBadges,
  };
}

function getCurrentCycleDay(g: GamificationState, today: string): number {
  const claimedSet = new Set(g.claimedCheckInDates);
  if (claimedSet.has(today)) {
    const streak = computeConsecutiveStreak(g.claimedCheckInDates, today);
    return ((Math.max(1, streak) - 1) % 7) + 1;
  }
  const yesterday = shiftIsoDate(today, -1);
  if (claimedSet.has(yesterday)) {
    const prevStreak = computeConsecutiveStreak(g.claimedCheckInDates, yesterday);
    return (prevStreak % 7) + 1;
  }
  return 1;
}

export function evaluateAndUnlockBadges(
  ctx: MinimalGamificationContext,
  today: string
): GamificationBadge[] {
  const g = ensureGamificationState(ctx);
  const existing = new Set(g.unlockedBadges.map((b) => b.id));
  const newlyUnlocked: GamificationBadge[] = [];

  const visitStreak = computeConsecutiveStreak(g.visitDates, today);
  const bestVisitStreak = Math.max(visitStreak, computeBestStreak(g.visitDates));
  const totalVisits = g.visitDates.length;

  const hasPerfectDay = ctx.plans.some(
    (p) => p.yogaDone && p.englishDone && p.debatesDone && p.selfDevDone && p.scriptDone
  );
  const totalCorrectExercises = ctx.words.reduce(
    (sum, w) => sum + (w.attemptHistoryJson || []).filter((a) => a.ok).length,
    0
  );
  const tasksCompleted = ctx.tasks.filter((t) => t.completed).length;
  const grammarCompleted = (ctx.grammarCompletedIdsJson || []).length;

  const checks: Array<{ id: string; met: boolean }> = [
    { id: 'first_visit', met: totalVisits >= 1 },
    { id: 'visit_3', met: bestVisitStreak >= 3 },
    { id: 'visit_7', met: bestVisitStreak >= 7 },
    { id: 'visit_14', met: totalVisits >= 14 },
    { id: 'perfect_day', met: hasPerfectDay },
    { id: 'words_10', met: totalCorrectExercises >= 10 },
    { id: 'words_50', met: totalCorrectExercises >= 50 },
    { id: 'tasks_5', met: tasksCompleted >= 5 },
    { id: 'grammar_5', met: grammarCompleted >= 5 },
  ];

  for (const check of checks) {
    if (!check.met || existing.has(check.id)) continue;
    const def = BADGE_CATALOG.find((b) => b.id === check.id);
    if (!def) continue;
    const badge: GamificationBadge = {
      id: def.id,
      titleUk: def.titleUk,
      descriptionUk: def.descriptionUk,
      iconKey: def.iconKey,
      earnedAt: today,
    };
    g.unlockedBadges.push(badge);
    existing.add(check.id);
    newlyUnlocked.push(badge);
  }

  return newlyUnlocked;
}

export function checkAndAwardPlanRewards(
  ctx: MinimalGamificationContext,
  todayPlan: DailyPlan,
  today: string
): void {
  const tracks: Array<{
    done: boolean;
    key: string;
    label: string;
    xp: number;
    sparks: number;
  }> = [
    { done: todayPlan.yogaDone, key: 'yoga', label: 'Йога дня', xp: 20, sparks: 10 },
    { done: todayPlan.englishDone, key: 'english', label: 'Англійська дня', xp: 25, sparks: 15 },
    { done: todayPlan.debatesDone, key: 'debates', label: 'Дебати дня', xp: 25, sparks: 15 },
    { done: todayPlan.selfDevDone, key: 'self_dev', label: 'Щось нове', xp: 20, sparks: 10 },
    { done: todayPlan.scriptDone, key: 'screenwriting', label: 'Сценаристика дня', xp: 25, sparks: 15 },
  ];

  for (const t of tracks) {
    if (t.done) {
      awardEventReward(ctx, `track:${today}:${t.key}`, today, `Виконано: ${t.label}`, t.xp, t.sparks, 'completion');
    }
  }

  if (tracks.every((t) => t.done)) {
    awardEventReward(
      ctx,
      `all5:${today}`,
      today,
      'Ідеальний день: усі 5 напрямів!',
      50,
      30,
      'milestone'
    );
  }
}

export function countExercisesDoneOnDate(words: WordItem[], date: string): number {
  let total = 0;
  for (const w of words) {
    for (const a of w.attemptHistoryJson || []) {
      if (a.date === date) total += 1;
    }
  }
  return total;
}

export function computeRealAccuracy7d(words: WordItem[], today: string): number {
  const cutoff = shiftIsoDate(today, -6);
  let total = 0;
  let ok = 0;
  for (const w of words) {
    for (const a of w.attemptHistoryJson || []) {
      if (a.date >= cutoff && a.date <= today) {
        total += 1;
        if (a.ok) ok += 1;
      }
    }
  }
  if (total === 0) return 0;
  return Math.round((ok / total) * 100);
}

const EXERCISE_TYPE_LABELS: Record<string, string> = {
  flashcard: 'Флеш-картки / свайп',
  fill_blank: 'Контекстний тест',
  synonym: 'Синоніми',
  antonym: 'Антоніми',
  collocations_build: 'Колокації й прийменники',
  spelling_audio: 'Диктант і правопис',
  match_pairs: 'Відповідники',
  error_spot: 'Знайди й виправ помилку',
  common_mistakes_drill: 'Типові пастки',
  practice: 'Практика слів',
};

export function computeAccuracyByType(
  words: WordItem[]
): Array<{ type: string; total: number; accuracy: number }> {
  const buckets = new Map<string, { total: number; ok: number }>();
  for (const w of words) {
    for (const a of w.attemptHistoryJson || []) {
      const key = a.exerciseType || 'practice';
      const cur = buckets.get(key) || { total: 0, ok: 0 };
      cur.total += 1;
      if (a.ok) cur.ok += 1;
      buckets.set(key, cur);
    }
  }
  return Array.from(buckets.entries())
    .map(([type, stat]) => ({
      type: EXERCISE_TYPE_LABELS[type] || type,
      total: stat.total,
      accuracy: stat.total > 0 ? Math.round((stat.ok / stat.total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export function buildGamificationSummary(
  ctx: MinimalGamificationContext,
  today: string
): DashboardGamificationSummary {
  const g = ensureGamificationState(ctx);
  const levelInfo = getLevelInfo(g.xp);
  const currentVisitStreak = computeConsecutiveStreak(g.visitDates, today);
  const bestVisitStreak = Math.max(currentVisitStreak, computeBestStreak(g.visitDates));
  const todayCheckedIn = g.claimedCheckInDates.includes(today);
  const dayInCycle = getCurrentCycleDay(g, today);

  const cycleReward = SEVEN_DAY_REWARDS[dayInCycle - 1] || SEVEN_DAY_REWARDS[0];
  const nextCheckInReward = {
    dayInCycle,
    xp: cycleReward.xp,
    sparks: cycleReward.sparks,
    labelUk: cycleReward.isGrand
      ? `Скриня Дня 7 (+${cycleReward.xp} XP, +${cycleReward.sparks} іскор)`
      : `Бонус Дня ${dayInCycle} (+${cycleReward.xp} XP, +${cycleReward.sparks} іскор)`,
  };

  const sevenDayLadder = SEVEN_DAY_REWARDS.map((item) => {
    const claimed = todayCheckedIn
      ? item.day <= dayInCycle
      : item.day < dayInCycle;
    const isCurrent = item.day === dayInCycle && !todayCheckedIn;
    return {
      day: item.day,
      xp: item.xp,
      sparks: item.sparks,
      claimed,
      isCurrent,
      isGrand: item.isGrand,
    };
  });

  const visitSet = new Set(g.visitDates);
  const claimedSet = new Set(g.claimedCheckInDates);
  const planMap = new Map(ctx.plans.map((p) => [p.date, p]));
  const visitedLast14Days = Array.from({ length: 14 }, (_, idx) => {
    const date = shiftIsoDate(today, -(13 - idx));
    const p = planMap.get(date);
    const completedTracks = p
      ? [p.yogaDone, p.englishDone, p.debatesDone, p.selfDevDone, p.scriptDone].filter(Boolean).length
      : 0;
    return {
      date,
      visited: visitSet.has(date),
      completedTracks,
      claimedGift: claimedSet.has(date),
    };
  });

  const todayPlan = planMap.get(today);
  const tracksDone = todayPlan
    ? [
        todayPlan.yogaDone,
        todayPlan.englishDone,
        todayPlan.debatesDone,
        todayPlan.selfDevDone,
        todayPlan.scriptDone,
      ].filter(Boolean).length
    : 0;

  const todayTasks = ctx.tasks.filter((t) => t.scheduledDate === today);
  const tasksDoneToday = todayTasks.filter((t) => t.completed).length;
  const tasksTotalToday = todayTasks.length;
  const exercisesDoneToday = countExercisesDoneOnDate(ctx.words, today);

  // Weighted completion % for today:
  // 5 daily tracks (5 pts) + daily check-in (1 pt) + daily word practice >= 5 (1 pt) + today's tasks (if any, up to tasksTotalToday pts)
  const totalPoints = 5 + 1 + 1 + tasksTotalToday;
  const earnedPoints =
    tracksDone +
    (todayCheckedIn ? 1 : 0) +
    Math.min(1, exercisesDoneToday / 5) +
    tasksDoneToday;
  const overallPercent = Math.min(100, Math.round((earnedPoints / Math.max(1, totalPoints)) * 100));

  const perfectDaysCount = ctx.plans.filter(
    (p) => p.yogaDone && p.englishDone && p.debatesDone && p.selfDevDone && p.scriptDone
  ).length;
  const totalTrackCompletions = ctx.plans.reduce(
    (sum, p) =>
      sum +
      [p.yogaDone, p.englishDone, p.debatesDone, p.selfDevDone, p.scriptDone].filter(Boolean).length,
    0
  );
  const totalTasksCompleted = ctx.tasks.filter((t) => t.completed).length;
  const totalExercisesCorrect = ctx.words.reduce(
    (sum, w) => sum + (w.attemptHistoryJson || []).filter((a) => a.ok).length,
    0
  );
  const masteredWordsCount = ctx.words.filter(
    (w) => w.status === 'вивчила' || w.status === 'знаю' || w.status === 'вивчено'
  ).length;

  const unlockedMap = new Map(g.unlockedBadges.map((b) => [b.id, b]));
  const allBadgesCatalog = BADGE_CATALOG.map((def) => {
    const found = unlockedMap.get(def.id);
    return {
      ...def,
      unlocked: Boolean(found),
      earnedAt: found?.earnedAt,
    };
  });

  return {
    xp: g.xp,
    sparks: g.sparks,
    ...levelInfo,
    currentVisitStreak,
    bestVisitStreak,
    totalVisitDays: g.visitDates.length,
    todayCheckedIn,
    nextCheckInReward,
    sevenDayLadder,
    visitedLast14Days,
    todayCompletion: {
      tracksDone,
      tracksTotal: 5,
      tasksDoneToday,
      tasksTotalToday,
      exercisesDoneToday,
      overallPercent,
    },
    allTimeCompletion: {
      perfectDaysCount,
      totalTrackCompletions,
      totalTasksCompleted,
      totalExercisesCorrect,
      masteredWordsCount,
      grammarCompletedCount: (ctx.grammarCompletedIdsJson || []).length,
      lessonsCompletedCount: ctx.completedLessonIds.length,
    },
    unlockedBadges: g.unlockedBadges,
    allBadgesCatalog,
    recentRewards: g.rewardLog.slice(0, 12),
  };
}
