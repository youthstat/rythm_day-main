import type { User } from 'firebase/auth';
import { APP_CONFIG } from '../config/appConfig.ts';
import { auth, connectOwnerGoogleAccount } from './firebase.ts';
import {
  loadCloudAppState,
  overwriteCloudWithLocalState,
  queueCloudAppStateSave,
  syncLocalStateToCloudNow,
} from './firestoreSync.ts';
import {
  WEEKLY_B2_C1_LESSONS,
  RECOMMENDED_FILMS_TO_WATCH,
  DEFAULT_CUSTOM_SECTIONS,
} from '../data/curriculumData.ts';
import {
  DEFAULT_DEVELOPER_PROPOSALS,
  extractDeveloperProposalTitlesFromFeedback,
} from '../data/grammarData.ts';
import {
  INITIAL_FEEDBACK_MD,
  INITIAL_WORD_BANK_MD,
} from '../data/initialSeedContent.ts';
import {
  canonicalWordKey,
  extractStructuredTutorFeedback,
  normalizeWordLookupKey,
} from './tutorFeedbackParser.ts';
import {
  findUkTranslation,
  isMissingUkTranslation,
  lookupLocalUkTranslation,
} from './autoTranslate.ts';
import { getFrequencyInfo } from './wordfreq.ts';
import { DEFAULT_REMINDER_SETTINGS } from './notifications.ts';
import { auditSpokenWordsLocally, type SpokenAuditSuggestion } from './spokenWordAudit.ts';
import {
  getAllAntonymsForWord,
  getAllSynonymsForWord,
  getWordPracticeCount,
  sortWordsByPriority,
} from './wordPracticeHelpers.ts';
import type {
  DailyEnglishPack,
  DailyPlan,
  DashboardResponse,
  DebateItem,
  DeveloperProposalItem,
  GamificationState,
  LessonItem,
  PersonalTaskItem,
  PhraseDrillItem,
  QuestionDrillItem,
  ScreenplayAnalysisNoteItem,
  ScreenwritingLogItem,
  SelfDevEntryItem,
  SingleTranslationCheckResult,
  StoryIdeaItem,
  TutorFeedbackItem,
  UserProfile,
  WordItem,
} from '../types/app.ts';
import {
  awardEventReward,
  buildGamificationSummary,
  checkAndAwardPlanRewards,
  claimDailyCheckInReward,
  computeAccuracyByType,
  computeRealAccuracy7d,
  computeTrackConsecutiveStreak,
  countExercisesDoneOnDate,
  createDefaultGamificationState,
  ensureGamificationState,
  evaluateAndUnlockBadges,
  recordDailyVisit,
  shiftIsoDate,
} from './gamification.ts';

const STORE_KEY = 'rytm_dnya_local_store_v2';

export interface LocalNoteItem {
  id: number;
  date: string;
  track: string;
  title: string | null;
  content: string;
}

export interface LocalMistakeItem {
  id: number;
  originalText: string;
  userFragment: string;
  correction: string;
  explanationUk: string;
  ruleUk: string;
  resolved: boolean;
  createdAt: string;
}

export interface LocalStoreState {
  nextId: number;
  user: UserProfile;
  plans: DailyPlan[];
  words: WordItem[];
  tasks: PersonalTaskItem[];
  debates: DebateItem[];
  selfDevEntries: SelfDevEntryItem[];
  screenplayNotes: ScreenplayAnalysisNoteItem[];
  screenwritingLogs?: ScreenwritingLogItem[];
  storyIdeas?: StoryIdeaItem[];
  screenwritingDaily?: Record<string, { didWriteToday: boolean; analyzedAndRead: boolean; pagesWritten: number }>;
  notes: LocalNoteItem[];
  mistakes: LocalMistakeItem[];
  tutorFeedbacks: TutorFeedbackItem[];
  developerProposals?: DeveloperProposalItem[];
  developerProposalsSeeded?: boolean;
  initialAssetsSeededV1?: boolean;
  translationsBackfilledV1?: boolean;
  frequencyBackfilledV1?: boolean;
  isAutoSeedOnly?: boolean;
  localUpdatedAt?: number;
  baseLockedAt?: string;
  baseWordsCount?: number;
  deletedWordMap?: Record<string, number>;
  completedLessonIds: number[];
  gamification?: GamificationState;
}

export function getKyivTodayClient(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Kyiv',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function createInitialState(): LocalStoreState {
  const today = getKyivTodayClient();
  return {
    nextId: 100,
    user: {
      id: 1,
      uid: 'local-owner',
      email: APP_CONFIG.ownerEmail,
      displayName: 'Особистий кабінет',
      englishLevel: 'B2',
      placementTestDone: true,
      accent: 'US',
      timezone: APP_CONFIG.timezone,
      yogaGoalMinutes: 60,
      readingGoalPages: 10,
        scheduleJson: [
        { id: 'yoga', time: '07:30', title: 'Йога (відмітка дня)', duration: 'щодня', track: 'yoga' },
        { id: 'english', time: '09:00', title: 'Англійська · Слова дня, вправи, питання й фрази', duration: '45 хв', track: 'english' },
        { id: 'debates', time: '14:00', title: 'Дебати · 1 год спілкування та інсайти', duration: '60 хв', track: 'debates' },
        { id: 'self_dev', time: '19:00', title: 'Щось нове · Нотатка дня', duration: 'щодня', track: 'self_dev' },
        { id: 'screenwriting', time: '20:30', title: 'Сценаристика · Розбір і 5+ сторінок', duration: '45 хв', track: 'screenwriting' },
      ],
      customSectionsJson: DEFAULT_CUSTOM_SECTIONS,
      watchedFilmsJson: [],
      grammarCompletedIdsJson: [],
      reminderSettingsJson: { ...DEFAULT_REMINDER_SETTINGS },
      adaptiveSettingsJson: {
        requestRetention: 0.9,
        highAccuracyNewLimit: 9,
        midAccuracyNewLimit: 6,
        pauseQueueThreshold: 60,
      },
    },
    plans: [
      {
        id: 1,
        date: today,
        englishDone: false,
        yogaDone: false,
        readingDone: false,
        scriptDone: false,
        debatesDone: false,
        selfDevDone: false,
        isMinimalDay: false,
      },
    ],
    words: [],
    tasks: [],
    debates: [],
    selfDevEntries: [],
    screenplayNotes: [],
    screenwritingLogs: [],
    storyIdeas: [],
    screenwritingDaily: {},
    notes: [],
    mistakes: [],
    tutorFeedbacks: [],
    developerProposals: DEFAULT_DEVELOPER_PROPOSALS.map((p, idx) => ({
      id: 1000 + idx,
      title: p.title,
      category: p.category,
      details: p.details,
      source: p.source,
      status: p.status || ('done' as const),
      createdAt: new Date().toISOString(),
    })),
    developerProposalsSeeded: true,
    initialAssetsSeededV1: false,
    completedLessonIds: [],
    gamification: createDefaultGamificationState(),
  };
}

function ensureInitialAssetsSeeded(state: LocalStoreState): boolean {
  if (state.initialAssetsSeededV1) return false;
  const today = getKyivTodayClient();
  applyLocalTutorFeedback(state, INITIAL_WORD_BANK_MD, today, 'English_word_bank_Nov_30.md');
  applyLocalTutorFeedback(state, INITIAL_FEEDBACK_MD, today, 'English_feedback_grades_debate_Nov_30.md');
  state.initialAssetsSeededV1 = true;
  return true;
}

function recordDeletedWordTombstones(state: LocalStoreState, words: WordItem[]) {
  if (!state.deletedWordMap) state.deletedWordMap = {};
  const now = Date.now();
  for (const w of words) {
    const k = canonicalWordKey(w.en) || w.en.trim().toLowerCase();
    if (k) state.deletedWordMap[k] = now;
  }
}

function clearDeletedWordTombstone(state: LocalStoreState, en: string) {
  if (!state.deletedWordMap) return;
  const k = canonicalWordKey(en) || en.trim().toLowerCase();
  if (k && state.deletedWordMap[k]) {
    delete state.deletedWordMap[k];
  }
}

function backfillMissingWordTranslations(state: LocalStoreState): boolean {
  let changed = false;
  for (const w of state.words) {
    if (isMissingUkTranslation(w.uk)) {
      const hit = lookupLocalUkTranslation(w.en);
      if (hit) {
        w.uk = hit;
        w.needsReview = false;
        if (Array.isArray(w.examplesJson) && w.examplesJson.length > 0 && !w.examplesJson[0].uk) {
          w.examplesJson = w.examplesJson.map((ex, idx) =>
            idx === 0 && !ex.uk ? { ...ex, uk: hit } : ex
          );
        }
        changed = true;
      }
    }
  }
  for (const fb of state.tutorFeedbacks || []) {
    if (!Array.isArray(fb.wordsToAddJson)) continue;
    for (const entry of fb.wordsToAddJson) {
      if (isMissingUkTranslation(entry.uk)) {
        const hit = lookupLocalUkTranslation(entry.en);
        if (hit) {
          entry.uk = hit;
          changed = true;
        }
      }
    }
  }
  if (!state.translationsBackfilledV1) {
    state.translationsBackfilledV1 = true;
    changed = true;
  }
  return changed;
}

function extractTopicCategoryFromReason(reasonText?: string | null): string | null {
  if (!reasonText) return null;
  const m = reasonText.match(/Словник:\s*([^(\n]+?)(?:\s*\([^)]*\))?$/i);
  if (m && m[1]) {
    const clean = m[1].trim();
    if (clean && !/^words?\s+to\s+learn/i.test(clean) && clean.length <= 42) {
      return clean;
    }
  }
  return null;
}

function inferDefaultCategoriesForWord(
  en: string,
  zipfScore: number,
  reasonOrWhereFound?: string | null
): Array<{ id: number; name: string; type: 'тема' | 'тип' | 'рівень' | 'ситуація' }> {
  const clean = en.trim().toLowerCase();
  const isPhrasalVerb = /^(?:to\s+)?[a-z]+\s+(?:someone\s+)?(up|down|out|in|on|off|away|back|over|through|into|around|rid of|forward to)\b/i.test(clean);
  const wordCount = clean.replace(/^to\s+/, '').split(/\s+/).filter(Boolean).length;
  const typeName = isPhrasalVerb
    ? 'фразове дієслово'
    : wordCount >= 3
      ? 'розмовна фраза'
      : wordCount === 2
        ? 'сталий вираз'
        : 'слово';
  const levelName = zipfScore >= 4.7 ? 'B1' : zipfScore >= 3.5 ? 'B2' : 'C1';
  const topicName = extractTopicCategoryFromReason(reasonOrWhereFound);
  return [
    ...(topicName ? [{ id: 3, name: topicName, type: 'тема' as const }] : []),
    { id: 1, name: typeName, type: 'тип' },
    { id: 2, name: levelName, type: 'рівень' },
  ];
}

const STATUS_RANK: Record<string, number> = {
  нове: 0,
  'не знаю': 1,
  вчу: 2,
  повторюю: 3,
  вивчила: 4,
  вивчено: 4,
};

function mergeWordPair(primary: WordItem, secondary: WordItem): WordItem {
  const pScore = (isMissingUkTranslation(primary.uk) ? 0 : 10) + (STATUS_RANK[primary.status] ?? 0) * 2 + (primary.ipa ? 2 : 0) + (primary.examplesJson?.length || 0);
  const sScore = (isMissingUkTranslation(secondary.uk) ? 0 : 10) + (STATUS_RANK[secondary.status] ?? 0) * 2 + (secondary.ipa ? 2 : 0) + (secondary.examplesJson?.length || 0);
  const base = pScore >= sScore ? primary : secondary;
  const other = pScore >= sScore ? secondary : primary;

  const uk = isMissingUkTranslation(base.uk)
    ? other.uk
    : base.uk;

  const catMap = new Map<string, { id: number; name: string; type: 'тема' | 'тип' | 'рівень' | 'ситуація' }>();
  for (const c of [...(base.categories || []), ...(other.categories || [])]) {
    const ck = `${c.type}:${c.name.toLowerCase()}`;
    if (!catMap.has(ck)) catMap.set(ck, c);
  }

  const exMap = new Map<string, { en: string; uk: string }>();
  for (const ex of [...(base.examplesJson || []), ...(other.examplesJson || [])]) {
    if (ex?.en && !exMap.has(ex.en.toLowerCase())) exMap.set(ex.en.toLowerCase(), ex);
  }

  const synMap = new Map<string, NonNullable<WordItem['synonyms']>[number]>();
  for (const s of [...(base.synonyms || []), ...(other.synonyms || [])]) {
    if (s?.synonymEn && !synMap.has(s.synonymEn.toLowerCase())) synMap.set(s.synonymEn.toLowerCase(), s);
  }

  const antSet = new Set<string>([...(base.antonymsJson || []), ...(other.antonymsJson || [])].filter(Boolean));
  const collSet = new Set<string>([...(base.collocationsJson || []), ...(other.collocationsJson || [])].filter(Boolean));
  const correctDays = Array.from(new Set([...(base.correctDaysJson || []), ...(other.correctDaysJson || [])]));
  const errorDays = Array.from(new Set([...(base.recentErrorDatesJson || []), ...(other.recentErrorDatesJson || [])])).slice(-15);
  const attempts = [...(base.attemptHistoryJson || []), ...(other.attemptHistoryJson || [])].slice(-20);

  const bestCard =
    (base.card?.reps ?? 0) >= (other.card?.reps ?? 0) ? base.card : other.card;

  return {
    ...base,
    uk,
    ipa: base.ipa || other.ipa || null,
    audioUrl: base.audioUrl || other.audioUrl || null,
    partOfSpeech: base.partOfSpeech || other.partOfSpeech || null,
    whereFound: base.whereFound || other.whereFound || null,
    needsReview: isMissingUkTranslation(uk) || Boolean(base.needsReview && other.needsReview),
    categories: Array.from(catMap.values()),
    examplesJson: Array.from(exMap.values()),
    synonyms: Array.from(synMap.values()),
    antonymsJson: Array.from(antSet),
    collocationsJson: Array.from(collSet),
    correctDaysJson: correctDays,
    recentErrorDatesJson: errorDays,
    attemptHistoryJson: attempts,
    card: bestCard || base.card || other.card || null,
  };
}

export function deduplicateWordsInState(state: LocalStoreState): boolean {
  if (!Array.isArray(state.words) || state.words.length <= 1) return false;
  const byCanonical = new Map<string, WordItem>();
  let changed = false;

  for (const w of state.words) {
    const cKey = canonicalWordKey(w.en) || normalizeWordLookupKey(w.en);
    if (!cKey) continue;
    const existing = byCanonical.get(cKey);
    if (!existing) {
      byCanonical.set(cKey, w);
    } else {
      byCanonical.set(cKey, mergeWordPair(existing, w));
      changed = true;
    }
  }

  if (changed) {
    state.words = Array.from(byCanonical.values());
  }
  return changed;
}

function backfillWordFrequenciesAndGroups(state: LocalStoreState): boolean {
  let changed = false;
  for (const w of state.words) {
    const info = getFrequencyInfo(w.en, typeof w.zipfScore === 'number' ? w.zipfScore : undefined);
    if (
      w.zipfScore === null ||
      w.zipfScore === undefined ||
      !state.frequencyBackfilledV1
    ) {
      if (w.zipfScore !== info.zipfScore || w.frequencyLabel !== info.frequencyLabel) {
        w.zipfScore = info.zipfScore;
        w.frequencyLabel = info.frequencyLabel;
        w.isNgsl = info.isNgsl;
        w.spokenUsage = info.spokenUsage;
        changed = true;
      }
    }
    if (!Array.isArray(w.categories) || w.categories.length === 0) {
      w.categories = inferDefaultCategoriesForWord(w.en, info.zipfScore, w.whereFound);
      changed = true;
    } else if (!w.categories.some((c) => c.type === 'тема')) {
      const topicName = extractTopicCategoryFromReason(w.whereFound);
      if (topicName) {
        w.categories = [...w.categories, { id: ++state.nextId, name: topicName, type: 'тема' }];
        changed = true;
      }
    }
    if (!w.partOfSpeech && w.en.includes(' ')) {
      w.partOfSpeech = /^(?:to\s+)?[a-z]+\s+(up|down|out|in|on|off|away|back|over|through|into|around)\b/i.test(w.en.trim())
        ? 'фразове дієслово'
        : 'фраза / вираз';
      changed = true;
    }
  }
  if (!state.frequencyBackfilledV1) {
    state.frequencyBackfilledV1 = true;
    changed = true;
  }
  return changed;
}

function loadState(): LocalStoreState {
  if (typeof window === 'undefined') {
    const init = createInitialState();
    ensureInitialAssetsSeeded(init);
    return init;
  }
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) {
      const init = createInitialState();
      ensureInitialAssetsSeeded(init);
      init.isAutoSeedOnly = true;
      saveState(init, true);
      return init;
    }
    const parsed = JSON.parse(raw) as LocalStoreState;
    if (!parsed.user.customSectionsJson || parsed.user.customSectionsJson.length === 0) {
      parsed.user.customSectionsJson = DEFAULT_CUSTOM_SECTIONS;
    }
    if (!Array.isArray(parsed.user.watchedFilmsJson)) {
      parsed.user.watchedFilmsJson = [];
    }
    if (!Array.isArray(parsed.storyIdeas)) {
      parsed.storyIdeas = [];
    }
    if (!Array.isArray(parsed.screenwritingLogs)) {
      parsed.screenwritingLogs = [];
    }
    if (!parsed.screenwritingDaily) {
      parsed.screenwritingDaily = {};
    }
    if (!Array.isArray(parsed.user.grammarCompletedIdsJson)) {
      parsed.user.grammarCompletedIdsJson = [];
    }
    if (!parsed.user.reminderSettingsJson) {
      parsed.user.reminderSettingsJson = { ...DEFAULT_REMINDER_SETTINGS };
    }
    ensureGamificationState(parsed);
    if (!parsed.developerProposalsSeeded) {
      const existing = Array.isArray(parsed.developerProposals) ? parsed.developerProposals : [];
      const seeded = DEFAULT_DEVELOPER_PROPOSALS.map((p) => ({
        id: ++parsed.nextId,
        title: p.title,
        category: p.category,
        details: p.details,
        source: p.source,
        status: p.status || ('done' as const),
        createdAt: new Date().toISOString(),
      }));
      parsed.developerProposals = [...existing, ...seeded];
      parsed.developerProposalsSeeded = true;
      saveState(parsed);
    } else if (Array.isArray(parsed.developerProposals)) {
      const doneTitles = new Set(
        DEFAULT_DEVELOPER_PROPOSALS.filter((p) => p.status === 'done').map((p) =>
          p.title.trim().toLowerCase()
        )
      );
      let changedDone = false;
      parsed.developerProposals = parsed.developerProposals.map((item) => {
        if (item.status !== 'done' && doneTitles.has(item.title.trim().toLowerCase())) {
          changedDone = true;
          return { ...item, status: 'done' as const };
        }
        return item;
      });
      if (changedDone) saveState(parsed);
    }
    // Clean up any accidentally imported header-title junk words from earlier parser
    const beforeLen = parsed.words.length;
    parsed.words = parsed.words
      .filter((w) => {
        const lower = (w.en || '').trim().toLowerCase();
        return !/^english\s+feedback\b/i.test(lower) && !/^hard work vs luck debate/i.test(lower);
      })
      .map((w) => ({ ...w, readingUk: '' }));
    if (parsed.words.length !== beforeLen) {
      saveState(parsed);
    }
    let needsSave = false;
    if (ensureInitialAssetsSeeded(parsed)) {
      needsSave = true;
    }
    if (deduplicateWordsInState(parsed)) {
      needsSave = true;
    }
    if (backfillMissingWordTranslations(parsed)) {
      needsSave = true;
    }
    if (backfillWordFrequenciesAndGroups(parsed)) {
      needsSave = true;
    }
    if (needsSave) {
      saveState(parsed);
    }
    return parsed;
  } catch {
    const init = createInitialState();
    ensureInitialAssetsSeeded(init);
    deduplicateWordsInState(init);
    return init;
  }
}

function saveState(state: LocalStoreState, skipCloudSync = false) {
  if (typeof window === 'undefined') return;
  if (!skipCloudSync) {
    state.isAutoSeedOnly = false;
    state.localUpdatedAt = Date.now();
  }
  window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
  if (!skipCloudSync) {
    queueCloudAppStateSave(state);
  }
}

export async function hydrateLocalStoreFromCloud(user: User): Promise<void> {
  const local = loadState();
  const merged = await loadCloudAppState(user, local);
  const deduped = deduplicateWordsInState(merged);
  const repairedTr = backfillMissingWordTranslations(merged);
  const repairedFreq = backfillWordFrequenciesAndGroups(merged);
  saveState(merged, !(deduped || repairedTr || repairedFreq));
}

export async function forceCloudSyncNow(): Promise<void> {
  const local = loadState();
  await syncLocalStateToCloudNow(local);
}

export function getWordBaseStatus(): {
  wordsCount: number;
  baseLockedAt: string | null;
  baseWordsCount: number | null;
} {
  const local = loadState();
  return {
    wordsCount: local.words.length,
    baseLockedAt: local.baseLockedAt || null,
    baseWordsCount: typeof local.baseWordsCount === 'number' ? local.baseWordsCount : null,
  };
}

export async function saveCurrentWordsAsFirebaseBase(): Promise<{
  count: number;
  baseLockedAt: string;
}> {
  const state = loadState();
  deduplicateWordsInState(state);
  const nowIso = new Date().toISOString();
  state.isAutoSeedOnly = false;
  state.initialAssetsSeededV1 = true;
  state.baseLockedAt = nowIso;
  state.baseWordsCount = state.words.length;
  state.localUpdatedAt = Date.now();

  let user = auth.currentUser;
  const ownerEmail = APP_CONFIG.ownerEmail.toLowerCase();
  if (!user || (user.email || '').trim().toLowerCase() !== ownerEmail) {
    user = await connectOwnerGoogleAccount();
  }

  state.user = {
    ...state.user,
    uid: user.uid,
    email: user.email || state.user.email,
    displayName: user.displayName || state.user.displayName,
  };

  window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
  await overwriteCloudWithLocalState(user, state);
  return {
    count: state.words.length,
    baseLockedAt: nowIso,
  };
}

function ensureTodayPlan(state: LocalStoreState): DailyPlan {
  const today = getKyivTodayClient();
  let plan = state.plans.find((p) => p.date === today);
  if (!plan) {
    plan = {
      id: ++state.nextId,
      date: today,
      englishDone: false,
      yogaDone: false,
      readingDone: false,
      scriptDone: false,
      debatesDone: false,
      selfDevDone: false,
      isMinimalDay: false,
    };
    state.plans.unshift(plan);
  }
  return plan;
}

function buildLessons(state: LocalStoreState): LessonItem[] {
  return WEEKLY_B2_C1_LESSONS.map((l) => {
    const done = state.completedLessonIds.includes(l.orderNum);
    return {
      id: l.orderNum,
      orderNum: l.orderNum,
      level: l.level,
      topicUk: l.topicUk,
      grammarTopicUk: l.grammarTopicUk,
      grammarExplanationUk: l.grammarExplanationUk,
      examplesJson: l.examplesJson,
      targetWordsJson: l.targetWordsJson,
      isCheckpoint: l.isCheckpoint,
      completed: done,
      locked: false,
      progress: done
        ? {
            stepsCompletedJson: {
              review: true,
              grammar: true,
              words: true,
              exercises: true,
              translation: true,
              dialogue: true,
            },
            completedAt: new Date().toISOString(),
            accuracy: 92,
          }
        : null,
    };
  });
}



export async function handleLocalApiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(String(options.body)) : {};
  const path = url.split('?')[0].replace(/^https?:\/\/[^/]+/, '');
  const state = loadState();
  const today = getKyivTodayClient();

  const buildLocalDailyPack = (): DailyEnglishPack => {
    const cleanedWords = sortWordsByPriority(
      state.words.map((w) => ({
        ...w,
        readingUk: '',
      }))
    );
    const newWords = cleanedWords.filter(
      (w) => w.status === 'нове' || getWordPracticeCount(w) === 0
    );
    const newIds = new Set(newWords.map((w) => w.id));
    const reviewWords = cleanedWords.filter((w) => !newIds.has(w.id));
    const phrases = cleanedWords.filter((w) => w.en.trim().includes(' '));
    const feedbacks = state.tutorFeedbacks || [];
    return {
      newWords,
      reviewWords,
      phrases,
      latestTutorFeedback: feedbacks[0] || null,
      feedbackHistory: feedbacks,
    };
  };

  if (path === '/api/me' && method === 'GET') {
    const todayPlan = ensureTodayPlan(state);
    recordDailyVisit(state, today);
    checkAndAwardPlanRewards(state, todayPlan, today);
    saveState(state);
    const allLessons = buildLessons(state);
    const currentLesson = allLessons.find((l) => !l.completed) || allLessons[0];
    const dueCardsCount = state.words.filter(
      (w) => !w.card?.due || new Date(w.card.due).getTime() <= Date.now()
    ).length;
    const pack = buildLocalDailyPack();

    const dash: DashboardResponse = {
      user: state.user,
      today,
      todayPlan,
      streaks: {
        english: computeTrackConsecutiveStreak(state.plans, today, 'englishDone'),
        yoga: computeTrackConsecutiveStreak(state.plans, today, 'yogaDone'),
        debates: computeTrackConsecutiveStreak(state.plans, today, 'debatesDone'),
        selfDev: computeTrackConsecutiveStreak(state.plans, today, 'selfDevDone'),
        screenwriting: computeTrackConsecutiveStreak(state.plans, today, 'scriptDone'),
      },
      dueCardsCount,
      accuracy7d: computeRealAccuracy7d(state.words, today),
      adaptive: {
        mode: 'Персональний',
        newWordsAllowed: 9,
        reviewLimit: 35,
        messageUk: auth.currentUser
          ? 'Хмарна синхронізація Firebase активна · Усі слова, фідбеки й прогрес збережено у твоєму акаунті.'
          : 'Усі слова, правила й фідбеки вже збережено. Натисни «☁ Підключити хмару» вгорі, щоб закріпити синхронізацію у Firebase.',
        harderExercises: true,
      },
      currentLesson,
      tasks: state.tasks,
      todayDebatesCount: state.debates.filter((d) => d.date === today).length,
      todayDebatesMinutes: state.debates
        .filter((d) => d.date === today)
        .reduce((s, d) => s + d.durationMinutes, 0),
      todaySelfDevCount: state.selfDevEntries.filter((e) => e.date === today).length,
      newWordsCount: pack.newWords.length,
      reviewWordsCount: pack.reviewWords.length,
      phrasesCount: pack.phrases.length,
      latestTutorFeedback: pack.latestTutorFeedback,
      screenplayCount: RECOMMENDED_FILMS_TO_WATCH.length,
      gamification: buildGamificationSummary(state, today),
    };
    return dash as T;
  }

  if (path === '/api/gamification/claim-daily' && method === 'POST') {
    const result = claimDailyCheckInReward(state, today);
    saveState(state);
    return {
      ...result,
      gamification: buildGamificationSummary(state, today),
    } as T;
  }

  if (path === '/api/me' && method === 'PATCH') {
    if (body.accent) state.user.accent = body.accent;
    if (Array.isArray(body.scheduleJson)) state.user.scheduleJson = body.scheduleJson;
    if (Array.isArray(body.customSectionsJson)) state.user.customSectionsJson = body.customSectionsJson;
    if (Array.isArray(body.watchedFilmsJson)) state.user.watchedFilmsJson = body.watchedFilmsJson;
    if (body.adaptiveSettingsJson) state.user.adaptiveSettingsJson = body.adaptiveSettingsJson;
    if (body.reminderSettingsJson) state.user.reminderSettingsJson = body.reminderSettingsJson;
    saveState(state);
    return state.user as T;
  }

  if (path === '/api/yoga/toggle' && method === 'POST') {
    const plan = ensureTodayPlan(state);
    plan.yogaDone = typeof body.done === 'boolean' ? body.done : !plan.yogaDone;
    checkAndAwardPlanRewards(state, plan, today);
    saveState(state);
    return plan as T;
  }

  if (path === '/api/self-dev/toggle' && method === 'POST') {
    const plan = ensureTodayPlan(state);
    const nextDone = typeof body.done === 'boolean' ? body.done : !plan.selfDevDone;
    plan.selfDevDone = nextDone;
    plan.readingDone = nextDone;
    checkAndAwardPlanRewards(state, plan, today);
    saveState(state);
    return plan as T;
  }

  if (path === '/api/daily/minimal-day' && method === 'POST') {
    const plan = ensureTodayPlan(state);
    plan.isMinimalDay = true;
    plan.yogaDone = true;
    plan.englishDone = true;
    plan.debatesDone = true;
    plan.selfDevDone = true;
    plan.scriptDone = true;
    checkAndAwardPlanRewards(state, plan, today);
    saveState(state);
    return plan as T;
  }

  // Tasks
  if (path === '/api/tasks' && method === 'GET') return state.tasks as T;
  if (path === '/api/tasks' && method === 'POST') {
    if (!body.title?.trim() || !body.deadlineAt?.trim()) {
      throw new Error('Вкажіть назву завдання та обов’язковий дедлайн');
    }
    const task: PersonalTaskItem = {
      id: ++state.nextId,
      title: body.title.trim(),
      track: body.track || 'general',
      scheduledDate: body.scheduledDate || today,
      deadlineAt: body.deadlineAt,
      note: body.note || null,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    state.tasks.push(task);
    saveState(state);
    return task as T;
  }
  if (path.startsWith('/api/tasks/') && method === 'PATCH') {
    const id = Number(path.split('/').pop());
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx !== -1) {
      const wasDone = state.tasks[idx].completed;
      state.tasks[idx] = { ...state.tasks[idx], ...body };
      if (!wasDone && state.tasks[idx].completed) {
        awardEventReward(
          state,
          `task:${state.tasks[idx].id}`,
          today,
          `Завдання: ${state.tasks[idx].title.slice(0, 36)}`,
          15,
          8,
          'completion'
        );
      }
      saveState(state);
      return state.tasks[idx] as T;
    }
    throw new Error('Завдання не знайдено');
  }
  if (path.startsWith('/api/tasks/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    state.tasks = state.tasks.filter((t) => t.id !== id);
    saveState(state);
    return { ok: true } as T;
  }

  // Debates
  if (path === '/api/debates' && method === 'GET') return state.debates as T;
  if (path === '/api/debates' && method === 'POST') {
    const item: DebateItem = {
      id: ++state.nextId,
      date: body.date || today,
      topic: String(body.topic || '').trim(),
      partnerOrFormat: body.partnerOrFormat || null,
      durationMinutes: Number(body.durationMinutes || 60),
      insights: String(body.insights || '').trim(),
      newPhrases: body.newPhrases || null,
      completed: true,
      createdAt: new Date().toISOString(),
    };
    state.debates.unshift(item);
    const plan = ensureTodayPlan(state);
    plan.debatesDone = true;
    checkAndAwardPlanRewards(state, plan, today);
    state.notes.unshift({
      id: ++state.nextId,
      date: item.date,
      track: 'debates',
      title: `Дебати (${item.durationMinutes} хв): ${item.topic}`,
      content: `${item.insights}${item.newPhrases ? `\n\nКлючові фрази: ${item.newPhrases}` : ''}`,
    });
    saveState(state);
    return item as T;
  }
  if (path.startsWith('/api/debates/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    state.debates = state.debates.filter((d) => d.id !== id);
    saveState(state);
    return { ok: true } as T;
  }

  // Self-dev ("Щось нове")
  if (path === '/api/self-dev' && method === 'GET') return state.selfDevEntries as T;
  if (path === '/api/self-dev' && method === 'POST') {
    const insightText = String(body.insight || '').trim();
    if (!insightText) {
      throw new Error('Напиши коротку нотатку для розділу «Щось нове»');
    }
    const item: SelfDevEntryItem = {
      id: ++state.nextId,
      date: body.date || today,
      title: String(body.title || '').trim() || 'Щось нове',
      category: body.category || 'щось нове',
      insight: insightText,
      actionStep: body.actionStep || null,
      sourceRef: body.sourceRef || null,
      createdAt: new Date().toISOString(),
    };
    state.selfDevEntries.unshift(item);
    const plan = ensureTodayPlan(state);
    plan.selfDevDone = true;
    plan.readingDone = true;
    checkAndAwardPlanRewards(state, plan, today);
    state.notes.unshift({
      id: ++state.nextId,
      date: item.date,
      track: 'self_dev',
      title: item.title,
      content: `${item.insight}${item.actionStep ? `\n\nНаступний крок: ${item.actionStep}` : ''}`,
    });
    saveState(state);
    return item as T;
  }
  if (path.startsWith('/api/self-dev/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    state.selfDevEntries = state.selfDevEntries.filter((e) => e.id !== id);
    saveState(state);
    return { ok: true } as T;
  }

  // Words (Manual only)
  if (path === '/api/words' && method === 'GET') {
    return state.words.map((w) => ({
      ...w,
      readingUk: '',
    })) as T;
  }
  if (path === '/api/words/preview' && method === 'POST') {
    const en = String(body.en || '').trim();
    const uk = String(body.uk || '').trim();
    const freqInfo = getFrequencyInfo(en);
    const defaultCats = inferDefaultCategoriesForWord(en, freqInfo.zipfScore).map((c) => ({
      name: c.name,
      type: c.type,
    }));

    // Try server-side Gemini AI enrichment first if server & GEMINI_API_KEY are active
    try {
      const statusRes = await fetch('/api/ai/status');
      const statusCt = statusRes.headers.get('content-type') || '';
      if (statusRes.ok && statusCt.includes('application/json')) {
        const statusData = (await statusRes.json()) as { aiConfigured?: boolean };
        if (statusData.aiConfigured) {
          const aiRes = await fetch('/api/ai/enrich-words', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ words: [{ en, uk }] }),
          });
          if (aiRes.ok) {
            const aiData = (await aiRes.json()) as {
              results?: Array<{
                enNormalized: string;
                spellingWarning: string | null;
                uk: string;
                translationMatch: boolean;
                ipa: string;
                partOfSpeech: string;
                register: string;
                zipfScore: number;
                spokenUsage: string;
                topic: string;
                wordType: 'слово' | 'фразове дієслово' | 'ідіома' | 'сталий вираз' | 'розмовна фраза';
                level: 'A2' | 'B1' | 'B2' | 'C1';
                exampleEn: string;
                exampleUk: string;
                examples?: Array<{ en: string; uk: string }>;
                collocations: string[];
                synonyms?: Array<{ synonymEn: string; translationUk: string; nuanceUk: string }>;
                antonyms: string[];
                similarMistakeUk: string;
              }>;
            };
            const firstAi = aiData.results?.[0];
            if (firstAi) {
              const aiFreq = getFrequencyInfo(firstAi.enNormalized || en, firstAi.zipfScore);
              const aiExamples =
                Array.isArray(firstAi.examples) && firstAi.examples.length > 0
                  ? firstAi.examples
                  : firstAi.exampleEn
                    ? [{ en: firstAi.exampleEn, uk: firstAi.exampleUk || firstAi.uk }]
                    : [];
              const aiSynonyms = Array.isArray(firstAi.synonyms)
                ? firstAi.synonyms
                    .filter((s) => s?.synonymEn)
                    .map((s) => ({
                      synonymEn: s.synonymEn.trim(),
                      translationUk: (s.translationUk || '').trim(),
                      frequencyLabel: 'Часто',
                      nuanceUk: (s.nuanceUk || 'Синонім з ШІ').trim(),
                    }))
                : [];
              return {
                duplicate: state.words.find((w) => w.en.toLowerCase() === en.toLowerCase()) || null,
                preview: {
                  enNormalized: firstAi.enNormalized || en,
                  spellingWarning: firstAi.spellingWarning || null,
                  translationMatch: firstAi.translationMatch ?? true,
                  suggestedTranslationUk: firstAi.uk || null,
                  ipa: firstAi.ipa || '',
                  readingUk: '',
                  audioUrl: '',
                  isIpaAiGenerated: true,
                  partOfSpeech: firstAi.partOfSpeech || '',
                  examples: aiExamples,
                  collocations: Array.isArray(firstAi.collocations) ? firstAi.collocations : [],
                  similarMistakes: firstAi.similarMistakeUk ? [firstAi.similarMistakeUk] : [],
                  zipfScore: aiFreq.zipfScore,
                  frequencyLabel: aiFreq.frequencyLabel,
                  isNgsl: aiFreq.isNgsl,
                  spokenUsage: firstAi.spokenUsage || aiFreq.spokenUsage,
                  isAiEstimated: true,
                  register: firstAi.register || 'нейтральне',
                  dataSource: 'gemini_ai',
                  suggestedCategories: [
                    ...(firstAi.topic ? [{ name: firstAi.topic, type: 'тема' as const }] : []),
                    ...(firstAi.wordType ? [{ name: firstAi.wordType, type: 'тип' as const }] : []),
                    ...(firstAi.level ? [{ name: firstAi.level, type: 'рівень' as const }] : []),
                  ],
                  synonyms: aiSynonyms,
                  antonyms: Array.isArray(firstAi.antonyms) ? firstAi.antonyms : [],
                },
              } as T;
            }
          }
        }
      }
    } catch {
      // Fall back cleanly to Free Dictionary + local frequency when AI server is unavailable
    }

    let ipa = '';
    let partOfSpeech = '';
    let audioUrl = '';
    let dictSynonyms: string[] = [];
    let dictAntonyms: string[] = [];
    let dictExampleEn = '';
    const lookupToken = en.replace(/^to\s+/i, '').trim();
    const [dictOk, suggestedTranslationUk] = await Promise.all([
      !lookupToken.includes(' ')
        ? fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lookupToken)}`)
            .then(async (r) => {
              if (!r.ok) return null;
              return (await r.json()) as Array<{
                phonetic?: string;
                phonetics?: Array<{ text?: string; audio?: string }>;
                meanings?: Array<{
                  partOfSpeech?: string;
                  synonyms?: string[];
                  antonyms?: string[];
                  definitions?: Array<{
                    example?: string;
                    synonyms?: string[];
                    antonyms?: string[];
                  }>;
                }>;
              }>;
            })
            .catch(() => null)
        : Promise.resolve(null),
      !uk ? findUkTranslation(en) : Promise.resolve(null),
    ]);
    if (dictOk) {
      const first = dictOk[0];
      ipa = first?.phonetic || first?.phonetics?.find((p) => p.text)?.text || '';
      audioUrl = first?.phonetics?.find((p) => p.audio)?.audio || '';
      partOfSpeech = first?.meanings?.[0]?.partOfSpeech || '';
      const synSet = new Set<string>();
      const antSet = new Set<string>();
      for (const m of first?.meanings || []) {
        for (const s of m.synonyms || []) synSet.add(s);
        for (const a of m.antonyms || []) antSet.add(a);
        for (const d of m.definitions || []) {
          if (!dictExampleEn && d.example) dictExampleEn = d.example;
          for (const s of d.synonyms || []) synSet.add(s);
          for (const a of d.antonyms || []) antSet.add(a);
        }
      }
      dictSynonyms = Array.from(synSet).slice(0, 6);
      dictAntonyms = Array.from(antSet).slice(0, 6);
    }
    const cKey = canonicalWordKey(en);
    const duplicate =
      state.words.find(
        (w) =>
          w.en.toLowerCase() === en.toLowerCase() ||
          (cKey && canonicalWordKey(w.en) === cKey)
      ) || null;
    return {
      duplicate,
      preview: {
        enNormalized: en,
        spellingWarning: null,
        translationMatch: true,
        suggestedTranslationUk,
        ipa,
        readingUk: '',
        audioUrl,
        isIpaAiGenerated: false,
        partOfSpeech:
          partOfSpeech ||
          (en.includes(' ') ? 'фраза / вираз' : ''),
        examples: dictExampleEn ? [{ en: dictExampleEn, uk: uk || suggestedTranslationUk || '' }] : [],
        collocations: [],
        similarMistakes: [],
        zipfScore: freqInfo.zipfScore,
        frequencyLabel: freqInfo.frequencyLabel,
        isNgsl: freqInfo.isNgsl,
        spokenUsage: freqInfo.spokenUsage,
        isAiEstimated: false,
        register: 'нейтральне',
        dataSource: ipa ? 'free_dictionary' : 'manual',
        suggestedCategories: defaultCats,
        synonyms: dictSynonyms.map((s) => ({
          synonymEn: s,
          translationUk: '',
          frequencyLabel: 'Інколи',
          nuanceUk: 'Зі словника Free Dictionary',
        })),
        antonyms: dictAntonyms,
      },
    } as T;
  }
  if (path === '/api/words/enrich-batch' && method === 'POST') {
    const requestedIds = Array.isArray(body.ids) ? new Set<number>(body.ids.map(Number)) : null;
    const mode = body.mode === 'ai_only' ? 'ai_only' : 'auto';
    const candidates = state.words
      .filter((w) => {
        if (requestedIds && requestedIds.size > 0) return requestedIds.has(w.id);
        const missingIpa = !w.ipa || !w.ipa.trim();
        const missingTopic = !(w.categories || []).some((c) => c.type === 'тема');
        const missingSyns = !w.synonyms || w.synonyms.length < 2;
        return missingIpa || missingTopic || !w.partOfSpeech || isMissingUkTranslation(w.uk) || missingSyns;
      })
      .slice(0, 20);

    if (candidates.length === 0) {
      return { updatedCount: 0, usedAi: false, message: 'Усі слова вже мають транскрипцію, групи, синоніми та частотність.' } as T;
    }

    let aiConfigured = false;
    try {
      const statusRes = await fetch('/api/ai/status');
      const ct = statusRes.headers.get('content-type') || '';
      if (statusRes.ok && ct.includes('application/json')) {
        const s = (await statusRes.json()) as { aiConfigured?: boolean };
        aiConfigured = Boolean(s.aiConfigured);
      }
    } catch {
      aiConfigured = false;
    }

    if (aiConfigured) {
      const aiRes = await fetch('/api/ai/enrich-words', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          words: candidates.map((w) => ({ id: w.id, en: w.en, uk: w.uk })),
        }),
      });
      const aiJson = await aiRes.json();
      if (!aiRes.ok) {
        throw new Error(aiJson?.error || 'Не вдалося виконати ШІ-перевірку слів');
      }
      const results = Array.isArray(aiJson?.results) ? aiJson.results : [];
      let updatedCount = 0;
      for (const item of results) {
        const target = candidates.find(
          (c) =>
            c.en.trim().toLowerCase() === String(item.en || '').trim().toLowerCase() ||
            c.en.trim().toLowerCase() === String(item.enNormalized || '').trim().toLowerCase()
        );
        if (!target) continue;
        const aiFreq = getFrequencyInfo(target.en, item.zipfScore);
        if (item.ipa) {
          target.ipa = item.ipa;
          target.isIpaAiGenerated = true;
        }
        if (isMissingUkTranslation(target.uk) && item.uk) {
          target.uk = item.uk;
          target.needsReview = false;
        }
        if (item.partOfSpeech) target.partOfSpeech = item.partOfSpeech;
        if (item.register) target.register = item.register;
        target.zipfScore = aiFreq.zipfScore;
        target.frequencyLabel = aiFreq.frequencyLabel;
        target.isNgsl = aiFreq.isNgsl;
        target.spokenUsage = item.spokenUsage || aiFreq.spokenUsage;
        target.isAiEstimated = true;
        target.dataSource = 'gemini_ai';
        const nextCats = [
          ...(item.topic ? [{ id: ++state.nextId, name: item.topic, type: 'тема' as const }] : []),
          ...(item.wordType ? [{ id: ++state.nextId, name: item.wordType, type: 'тип' as const }] : []),
          ...(item.level ? [{ id: ++state.nextId, name: item.level, type: 'рівень' as const }] : []),
        ];
        if (nextCats.length > 0) target.categories = nextCats;
        const aiExamples =
          Array.isArray(item.examples) && item.examples.length > 0
            ? item.examples.filter((e: { en?: string }) => Boolean(e?.en))
            : item.exampleEn
              ? [{ en: item.exampleEn, uk: item.exampleUk || target.uk }]
              : [];
        if (aiExamples.length > 0) {
          const exSeen = new Set((target.examplesJson || []).map((e) => e.en.toLowerCase()));
          const mergedEx = [...(target.examplesJson || [])];
          for (const ex of aiExamples) {
            if (!exSeen.has(String(ex.en).toLowerCase())) {
              mergedEx.push({ en: String(ex.en), uk: String(ex.uk || target.uk) });
              exSeen.add(String(ex.en).toLowerCase());
            }
          }
          target.examplesJson = mergedEx.slice(0, 3);
        }
        if (Array.isArray(item.collocations) && item.collocations.length > 0) {
          target.collocationsJson = Array.from(new Set([...(target.collocationsJson || []), ...item.collocations])).slice(0, 5);
        }
        if (Array.isArray(item.synonyms) && item.synonyms.length > 0) {
          const existingSynMap = new Map(
            (target.synonyms || []).map((s) => [s.synonymEn.trim().toLowerCase(), s])
          );
          for (const s of item.synonyms) {
            const synEn = String(s?.synonymEn || '').trim();
            if (!synEn) continue;
            if (!existingSynMap.has(synEn.toLowerCase())) {
              existingSynMap.set(synEn.toLowerCase(), {
                synonymEn: synEn,
                translationUk: String(s.translationUk || '').trim(),
                frequencyLabel: 'Часто',
                nuanceUk: String(s.nuanceUk || 'Синонім з ШІ').trim(),
              });
            }
          }
          target.synonyms = Array.from(existingSynMap.values()).slice(0, 6);
        }
        if (Array.isArray(item.antonyms) && item.antonyms.length > 0) {
          target.antonymsJson = Array.from(
            new Set([...(target.antonymsJson || []), ...item.antonyms.map((a: string) => String(a).trim()).filter(Boolean)])
          ).slice(0, 5);
        }
        if (item.similarMistakeUk && (!target.similarMistakesJson || target.similarMistakesJson.length === 0)) {
          target.similarMistakesJson = [item.similarMistakeUk];
        }
        updatedCount += 1;
      }
      saveState(state);
      return {
        updatedCount,
        usedAi: true,
        message: `ШІ розширив картки (синоніми, антоніми, приклади, IPA) для ${updatedCount} слів.`,
      } as T;
    }

    if (mode === 'ai_only') {
      throw new Error(
        'Серверний ключ ШІ (GEMINI_API_KEY) не налаштований у Settings > Secrets. Ви можете скористатися заповненням IPA зі словника Free Dictionary.'
      );
    }

    // Fallback when AI server key is unavailable: real Free Dictionary IPA + local classification & Zipf frequency
    let updatedCount = 0;
    const chunkSize = 5;
    for (let i = 0; i < candidates.length; i += chunkSize) {
      const chunk = candidates.slice(i, i + chunkSize);
      await Promise.all(
        chunk.map(async (w) => {
          const info = getFrequencyInfo(w.en, w.zipfScore ?? undefined);
          let changed = false;
          if (!w.ipa || !w.synonyms?.length || !w.antonymsJson?.length) {
            const lookupToken = w.en.trim().replace(/^to\s+/i, '').trim();
            const singleWord = !lookupToken.includes(' ');
            if (singleWord) {
              try {
                const res = await fetch(
                  `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lookupToken)}`
                );
                if (res.ok) {
                  const arr = (await res.json()) as Array<{
                    phonetic?: string;
                    phonetics?: Array<{ text?: string; audio?: string }>;
                    meanings?: Array<{
                      partOfSpeech?: string;
                      synonyms?: string[];
                      antonyms?: string[];
                      definitions?: Array<{
                        example?: string;
                        synonyms?: string[];
                        antonyms?: string[];
                      }>;
                    }>;
                  }>;
                  const first = arr[0];
                  const dictIpa = first?.phonetic || first?.phonetics?.find((p) => p.text)?.text || '';
                  const dictAudio = first?.phonetics?.find((p) => p.audio)?.audio || '';
                  const dictPos = first?.meanings?.[0]?.partOfSpeech || '';
                  const synSet = new Set<string>();
                  const antSet = new Set<string>();
                  let dictEx = '';
                  for (const m of first?.meanings || []) {
                    for (const s of m.synonyms || []) synSet.add(s);
                    for (const a of m.antonyms || []) antSet.add(a);
                    for (const d of m.definitions || []) {
                      if (!dictEx && d.example) dictEx = d.example;
                      for (const s of d.synonyms || []) synSet.add(s);
                      for (const a of d.antonyms || []) antSet.add(a);
                    }
                  }
                  if (dictIpa && !w.ipa) {
                    w.ipa = dictIpa;
                    w.isIpaAiGenerated = false;
                    changed = true;
                  }
                  if (dictAudio && !w.audioUrl) {
                    w.audioUrl = dictAudio;
                    changed = true;
                  }
                  if (dictPos && !w.partOfSpeech) {
                    w.partOfSpeech = dictPos;
                    changed = true;
                  }
                  if (synSet.size > 0 && (!w.synonyms || w.synonyms.length === 0)) {
                    w.synonyms = Array.from(synSet).slice(0, 5).map((s) => ({
                      synonymEn: s,
                      translationUk: '',
                      frequencyLabel: 'Інколи',
                      nuanceUk: 'Зі словника Free Dictionary',
                    }));
                    changed = true;
                  }
                  if (antSet.size > 0 && (!w.antonymsJson || w.antonymsJson.length === 0)) {
                    w.antonymsJson = Array.from(antSet).slice(0, 5);
                    changed = true;
                  }
                  if (dictEx && (!w.examplesJson || w.examplesJson.length === 0)) {
                    w.examplesJson = [{ en: dictEx, uk: w.uk }];
                    changed = true;
                  }
                }
              } catch {
                // ignore offline lookup errors
              }
            }
          }
          if (w.zipfScore !== info.zipfScore || w.frequencyLabel !== info.frequencyLabel) {
            w.zipfScore = info.zipfScore;
            w.frequencyLabel = info.frequencyLabel;
            w.isNgsl = info.isNgsl;
            w.spokenUsage = info.spokenUsage;
            changed = true;
          }
          if (!w.categories || w.categories.length === 0) {
            w.categories = inferDefaultCategoriesForWord(w.en, info.zipfScore);
            changed = true;
          }
          if (changed) updatedCount += 1;
        })
      );
    }
    saveState(state);
    return {
      updatedCount,
      usedAi: false,
      message: `Оновлено частотність, групи та словникову IPA для ${updatedCount} слів (без ШІ: для повного AI-розбору додайте GEMINI_API_KEY у Settings > Secrets).`,
    } as T;
  }
  if (path === '/api/words/import-csv' && method === 'POST') {
    const csv = String(body.csv || '').trim();
    if (!csv) throw new Error('Порожній CSV');
    const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let importedCount = 0;
    for (const line of lines) {
      if (line.toLowerCase().startsWith('en,uk')) continue;
      const parts = line.split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
      const en = parts[0] || '';
      const rawUk = parts[1] || '';
      if (!en) continue;
      const cKey = canonicalWordKey(en);
      if (
        state.words.some(
          (w) =>
            w.en.toLowerCase() === en.toLowerCase() ||
            (cKey && canonicalWordKey(w.en) === cKey)
        )
      ) continue;
      const uk = rawUk || (await findUkTranslation(en)) || 'уточнити переклад';
      const freq = getFrequencyInfo(en);
      state.words.unshift({
        id: ++state.nextId,
        en,
        uk,
        whereFound: parts[7] || 'Імпорт CSV',
        ipa: parts[2] || null,
        readingUk: '',
        audioUrl: null,
        partOfSpeech: parts[3] || (en.includes(' ') ? 'фраза / вираз' : null),
        examplesJson: [],
        collocationsJson: [],
        antonymsJson: [],
        similarMistakesJson: [],
        zipfScore: freq.zipfScore,
        frequencyLabel: parts[4] || freq.frequencyLabel,
        isNgsl: freq.isNgsl,
        spokenUsage: freq.spokenUsage,
        isAiEstimated: false,
        isIpaAiGenerated: false,
        needsReview: isMissingUkTranslation(uk),
        register: parts[5] || 'нейтральне',
        dataSource: 'csv',
        status: parts[6] || 'нове',
        correctDaysJson: [],
        recentErrorDatesJson: [],
        attemptHistoryJson: [],
        sentenceSuccessCount: 0,
        createdAt: new Date().toISOString(),
        categories: inferDefaultCategoriesForWord(en, freq.zipfScore, parts[7]),
        synonyms: [],
        card: { due: new Date().toISOString(), scheduledDays: 0, reps: 0, lapses: 0, state: 0 },
      });
      clearDeletedWordTombstone(state, en);
      importedCount += 1;
    }
    saveState(state);
    return { importedCount } as T;
  }
  if (path === '/api/words/auto-translate-missing' && method === 'POST') {
    const missing = state.words.filter((w) => isMissingUkTranslation(w.uk));
    let updatedCount = 0;
    const batchSize = 5;
    for (let i = 0; i < missing.length && i < 40; i += batchSize) {
      const chunk = missing.slice(i, i + batchSize);
      const translations = await Promise.all(chunk.map((w) => findUkTranslation(w.en)));
      chunk.forEach((w, idx) => {
        const tr = translations[idx];
        if (tr) {
          w.uk = tr;
          w.needsReview = false;
          if (Array.isArray(w.examplesJson) && w.examplesJson.length > 0 && !w.examplesJson[0].uk) {
            w.examplesJson = w.examplesJson.map((ex, exIdx) =>
              exIdx === 0 && !ex.uk ? { ...ex, uk: tr } : ex
            );
          }
          updatedCount += 1;
        }
      });
    }
    if (updatedCount > 0) {
      backfillMissingWordTranslations(state);
      saveState(state);
    }
    return { updatedCount } as T;
  }
  if (path === '/api/words' && method === 'POST') {
    const en = String(body.en || '').trim();
    const rawUk = String(body.uk || '').trim();
    const uk = rawUk || (await findUkTranslation(en)) || 'уточнити переклад';
    const cKey = canonicalWordKey(en);
    const dup = state.words.find(
      (w) =>
        w.en.toLowerCase() === en.toLowerCase() ||
        (cKey && canonicalWordKey(w.en) === cKey)
    );
    if (dup && !body.allowAppendMeaning) {
      throw new Error(`Слово «${dup.en}» вже є у словнику.`);
    }
    if (dup && body.allowAppendMeaning) {
      if (!dup.uk.toLowerCase().includes(uk.toLowerCase())) {
        dup.uk = `${dup.uk}; ${uk}`;
      }
      saveState(state);
      return dup as T;
    }
    const freqInfo = getFrequencyInfo(en, typeof body.zipfScore === 'number' ? body.zipfScore : undefined);
    const createdCategories =
      Array.isArray(body.categories) && body.categories.length > 0
        ? body.categories
        : inferDefaultCategoriesForWord(en, freqInfo.zipfScore);

    const created: WordItem = {
      id: ++state.nextId,
      en,
      uk,
      whereFound: body.whereFound || null,
      ipa: body.ipa || null,
      readingUk: '',
      audioUrl: body.audioUrl || null,
      partOfSpeech: body.partOfSpeech || (en.includes(' ') ? 'фраза / вираз' : null),
      examplesJson: Array.isArray(body.examples) ? body.examples : [],
      collocationsJson: Array.isArray(body.collocations) ? body.collocations : [],
      antonymsJson: Array.isArray(body.antonyms) ? body.antonyms : [],
      similarMistakesJson: Array.isArray(body.similarMistakes) ? body.similarMistakes : [],
      zipfScore: freqInfo.zipfScore,
      frequencyLabel: body.frequencyLabel && body.frequencyLabel !== 'Інколи' ? body.frequencyLabel : freqInfo.frequencyLabel,
      isNgsl: typeof body.isNgsl === 'boolean' ? body.isNgsl : freqInfo.isNgsl,
      spokenUsage: body.spokenUsage || freqInfo.spokenUsage,
      isAiEstimated: Boolean(body.isAiEstimated),
      isIpaAiGenerated: Boolean(body.isIpaAiGenerated),
      needsReview: false,
      register: body.register || 'нейтральне',
      dataSource: body.dataSource || 'manual',
      status: 'нове',
      correctDaysJson: [],
      recentErrorDatesJson: [],
      attemptHistoryJson: [],
      sentenceSuccessCount: 0,
      createdAt: new Date().toISOString(),
      synonyms: Array.isArray(body.synonyms) ? body.synonyms : [],
      categories: createdCategories,
      card: {
        due: new Date().toISOString(),
        scheduledDays: 0,
        reps: 0,
        lapses: 0,
        state: 0,
      },
    };
    state.words.unshift(created);
    clearDeletedWordTombstone(state, en);
    saveState(state);
    return created as T;
  }
  if (path.startsWith('/api/words/') && path.endsWith('/expand') && method === 'POST') {
    const id = Number(path.split('/')[3]);
    const target = state.words.find((w) => w.id === id);
    if (!target) throw new Error('Слово не знайдено');

    let usedAi = false;
    try {
      const statusRes = await fetch('/api/ai/status');
      const ct = statusRes.headers.get('content-type') || '';
      if (statusRes.ok && ct.includes('application/json')) {
        const s = (await statusRes.json()) as { aiConfigured?: boolean };
        if (s.aiConfigured) {
          const aiRes = await fetch('/api/ai/enrich-words', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ words: [{ id: target.id, en: target.en, uk: target.uk }] }),
          });
          if (aiRes.ok) {
            const aiJson = await aiRes.json();
            const item = Array.isArray(aiJson?.results) ? aiJson.results[0] : null;
            if (item) {
              usedAi = true;
              const aiFreq = getFrequencyInfo(target.en, item.zipfScore);
              if (item.ipa) {
                target.ipa = item.ipa;
                target.isIpaAiGenerated = true;
              }
              if (isMissingUkTranslation(target.uk) && item.uk) {
                target.uk = item.uk;
                target.needsReview = false;
              }
              if (item.partOfSpeech) target.partOfSpeech = item.partOfSpeech;
              if (item.register) target.register = item.register;
              target.zipfScore = aiFreq.zipfScore;
              target.frequencyLabel = aiFreq.frequencyLabel;
              target.isNgsl = aiFreq.isNgsl;
              target.spokenUsage = item.spokenUsage || aiFreq.spokenUsage;
              target.isAiEstimated = true;
              target.dataSource = 'gemini_ai';
              const aiExamples =
                Array.isArray(item.examples) && item.examples.length > 0
                  ? item.examples
                  : item.exampleEn
                    ? [{ en: item.exampleEn, uk: item.exampleUk || target.uk }]
                    : [];
              if (aiExamples.length > 0) {
                const seenEx = new Set((target.examplesJson || []).map((e) => e.en.toLowerCase()));
                const merged = [...(target.examplesJson || [])];
                for (const ex of aiExamples) {
                  if (ex?.en && !seenEx.has(ex.en.toLowerCase())) {
                    merged.push({ en: ex.en, uk: ex.uk || target.uk });
                    seenEx.add(ex.en.toLowerCase());
                  }
                }
                target.examplesJson = merged.slice(0, 3);
              }
              if (Array.isArray(item.collocations) && item.collocations.length > 0) {
                target.collocationsJson = Array.from(new Set([...(target.collocationsJson || []), ...item.collocations])).slice(0, 5);
              }
              if (Array.isArray(item.synonyms) && item.synonyms.length > 0) {
                const synMap = new Map(
                  (target.synonyms || []).map((x) => [x.synonymEn.trim().toLowerCase(), x])
                );
                for (const syn of item.synonyms) {
                  const sEn = String(syn?.synonymEn || '').trim();
                  if (!sEn) continue;
                  if (!synMap.has(sEn.toLowerCase())) {
                    synMap.set(sEn.toLowerCase(), {
                      synonymEn: sEn,
                      translationUk: String(syn.translationUk || '').trim(),
                      frequencyLabel: 'Часто',
                      nuanceUk: String(syn.nuanceUk || 'Синонім з ШІ').trim(),
                    });
                  }
                }
                target.synonyms = Array.from(synMap.values()).slice(0, 6);
              }
              if (Array.isArray(item.antonyms) && item.antonyms.length > 0) {
                target.antonymsJson = Array.from(new Set([...(target.antonymsJson || []), ...item.antonyms])).slice(0, 5);
              }
              if (item.similarMistakeUk) {
                target.similarMistakesJson = Array.from(new Set([...(target.similarMistakesJson || []), item.similarMistakeUk])).slice(0, 3);
              }
            }
          }
        }
      }
    } catch {
      // fall back cleanly to thesaurus + Free Dictionary
    }

    // Also supplement from local thesaurus + Free Dictionary API so single-word & phrases always get rich synonyms/antonyms/IPA
    const lookupToken = target.en.trim().replace(/^to\s+/i, '').trim();
    if (!lookupToken.includes(' ') && (!target.ipa || (target.synonyms?.length || 0) < 3 || (target.antonymsJson?.length || 0) < 2)) {
      try {
        const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lookupToken)}`);
        if (res.ok) {
          const arr = (await res.json()) as Array<{
            phonetic?: string;
            phonetics?: Array<{ text?: string; audio?: string }>;
            meanings?: Array<{
              partOfSpeech?: string;
              synonyms?: string[];
              antonyms?: string[];
              definitions?: Array<{ example?: string; synonyms?: string[]; antonyms?: string[] }>;
            }>;
          }>;
          const first = arr[0];
          const dictIpa = first?.phonetic || first?.phonetics?.find((p) => p.text)?.text || '';
          const dictAudio = first?.phonetics?.find((p) => p.audio)?.audio || '';
          const dictPos = first?.meanings?.[0]?.partOfSpeech || '';
          if (dictIpa && !target.ipa) target.ipa = dictIpa;
          if (dictAudio && !target.audioUrl) target.audioUrl = dictAudio;
          if (dictPos && !target.partOfSpeech) target.partOfSpeech = dictPos;
          const synSet = new Set<string>();
          const antSet = new Set<string>();
          for (const m of first?.meanings || []) {
            for (const s of m.synonyms || []) synSet.add(s);
            for (const a of m.antonyms || []) antSet.add(a);
            for (const d of m.definitions || []) {
              if (d.example && (!target.examplesJson || target.examplesJson.length < 2)) {
                const exists = (target.examplesJson || []).some((e) => e.en.toLowerCase() === d.example!.toLowerCase());
                if (!exists) {
                  target.examplesJson = [...(target.examplesJson || []), { en: d.example, uk: target.uk }];
                }
              }
              for (const s of d.synonyms || []) synSet.add(s);
              for (const a of d.antonyms || []) antSet.add(a);
            }
          }
          if (synSet.size > 0) {
            const existing = new Map((target.synonyms || []).map((x) => [x.synonymEn.toLowerCase(), x]));
            for (const s of Array.from(synSet).slice(0, 6)) {
              if (!existing.has(s.toLowerCase())) {
                existing.set(s.toLowerCase(), {
                  synonymEn: s,
                  translationUk: '',
                  frequencyLabel: 'Часто',
                  nuanceUk: 'Зі словника Free Dictionary',
                });
              }
            }
            target.synonyms = Array.from(existing.values()).slice(0, 6);
          }
          if (antSet.size > 0) {
            target.antonymsJson = Array.from(new Set([...(target.antonymsJson || []), ...Array.from(antSet)])).slice(0, 5);
          }
        }
      } catch {
        // ignore network issues
      }
    }

    // Merge rich curated thesaurus synonyms/antonyms so UI & flashcards show full set immediately
    const mergedSyns = getAllSynonymsForWord(target).slice(0, 6);
    if (mergedSyns.length > 0) {
      target.synonyms = mergedSyns;
    }
    const mergedAnts = getAllAntonymsForWord(target).slice(0, 5);
    if (mergedAnts.length > 0) {
      target.antonymsJson = mergedAnts;
    }

    saveState(state);
    const addedSummaryUk = `Картку «${target.en}» розширено: синонімів ${target.synonyms?.length || 0}, антонімів ${target.antonymsJson?.length || 0}, прикладів ${target.examplesJson?.length || 0}${target.ipa ? `, IPA ${target.ipa}` : ''}.`;
    return { word: target, usedAi, addedSummaryUk } as T;
  }

  if (path === '/api/words/audit-spoken' && method === 'POST') {
    const { items: localItems } = auditSpokenWordsLocally(state.words);
    const localById = new Map<number, SpokenAuditSuggestion>(localItems.map((it) => [it.wordId, it]));
    let usedAi = false;

    // Also query Gemini for borderline/uncommon words not already flagged locally
    try {
      const statusRes = await fetch('/api/ai/status');
      const ct = statusRes.headers.get('content-type') || '';
      if (statusRes.ok && ct.includes('application/json')) {
        const s = (await statusRes.json()) as { aiConfigured?: boolean };
        if (s.aiConfigured) {
          const candidates = state.words
            .filter((w) => !localById.has(w.id) && ((w.zipfScore ?? 3.5) < 4.2 || w.frequencyLabel === 'Рідко' || w.frequencyLabel === 'Інколи'))
            .slice(0, 50);
          if (candidates.length > 0) {
            const aiRes = await fetch('/api/ai/audit-spoken-words', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                words: candidates.map((w) => ({ en: w.en, uk: w.uk, zipfScore: w.zipfScore ?? undefined })),
              }),
            });
            if (aiRes.ok) {
              const aiJson = (await aiRes.json()) as {
                results?: Array<{
                  en: string;
                  action: 'keep' | 'replace' | 'remove';
                  replacementEn?: string | null;
                  replacementUk?: string | null;
                  replacementIpa?: string | null;
                  reasonUk: string;
                }>;
              };
              usedAi = true;
              for (const r of aiJson.results || []) {
                if (r.action === 'keep') continue;
                const match = candidates.find((c) => c.en.trim().toLowerCase() === r.en.trim().toLowerCase());
                if (!match || localById.has(match.id)) continue;
                localById.set(match.id, {
                  wordId: match.id,
                  en: match.en,
                  uk: match.uk,
                  action: r.action,
                  replacementEn: r.replacementEn || undefined,
                  replacementUk: r.replacementUk || undefined,
                  replacementIpa: r.replacementIpa || undefined,
                  reasonUk: r.reasonUk,
                  zipfScore: match.zipfScore,
                  source: 'ai',
                });
              }
            }
          }
        }
      }
    } catch {
      // keep local audit results
    }

    const items: SpokenAuditSuggestion[] = Array.from(localById.values()).sort((a, b) =>
      a.action === b.action ? a.en.localeCompare(b.en) : a.action === 'remove' ? -1 : 1
    );
    return {
      items,
      totalWords: state.words.length,
      usedAi,
    } as T;
  }

  if (path === '/api/words/apply-spoken-audit' && method === 'POST') {
    const actions: Array<{
      wordId: number;
      action: 'remove' | 'replace';
      replacementEn?: string;
      replacementUk?: string;
      replacementIpa?: string;
    }> = Array.isArray(body.actions) ? [...body.actions] : [];

    if (Array.isArray(body.removals)) {
      for (const id of body.removals) {
        actions.push({ wordId: Number(id), action: 'remove' });
      }
    }
    if (Array.isArray(body.replacements)) {
      for (const rep of body.replacements as Array<{
        wordId: number;
        replacementEn: string;
        replacementUk?: string;
        replacementIpa?: string;
      }>) {
        actions.push({
          wordId: Number(rep.wordId),
          action: 'replace',
          replacementEn: rep.replacementEn,
          replacementUk: rep.replacementUk,
          replacementIpa: rep.replacementIpa,
        });
      }
    }

    let removedCount = 0;
    let replacedCount = 0;
    let mergedCount = 0;

    for (const act of actions) {
      const idx = state.words.findIndex((w) => w.id === act.wordId);
      if (idx === -1) continue;
      const target = state.words[idx];

      if (act.action === 'remove') {
        recordDeletedWordTombstones(state, [target]);
        state.words.splice(idx, 1);
        removedCount += 1;
        continue;
      }

      if (act.action === 'replace' && act.replacementEn?.trim()) {
        const nextEn = act.replacementEn.trim();
        const nextCanon = canonicalWordKey(nextEn);
        const existingDup = state.words.find(
          (w) =>
            w.id !== target.id &&
            (w.en.toLowerCase() === nextEn.toLowerCase() || (nextCanon && canonicalWordKey(w.en) === nextCanon))
        );
        recordDeletedWordTombstones(state, [target]);

        if (existingDup) {
          // Merge cleanly into existing conversational phrase without duplicate!
          if (act.replacementUk && !existingDup.uk.toLowerCase().includes(act.replacementUk.toLowerCase())) {
            existingDup.uk = `${existingDup.uk}; ${act.replacementUk}`;
          }
          state.words.splice(idx, 1);
          mergedCount += 1;
        } else {
          const nextUk = act.replacementUk?.trim() || target.uk;
          const nextFreq = getFrequencyInfo(nextEn);
          target.en = nextEn;
          target.uk = nextUk;
          if (act.replacementIpa) target.ipa = act.replacementIpa;
          target.zipfScore = nextFreq.zipfScore;
          target.frequencyLabel = nextFreq.frequencyLabel;
          target.isNgsl = nextFreq.isNgsl;
          target.spokenUsage = nextFreq.spokenUsage;
          target.register = 'розмовне';
          target.categories = inferDefaultCategoriesForWord(nextEn, nextFreq.zipfScore, target.whereFound);
          clearDeletedWordTombstone(state, nextEn);
          replacedCount += 1;
        }
      }
    }

    deduplicateWordsInState(state);
    saveState(state);
    return {
      removedCount,
      replacedCount,
      mergedCount,
      remainingCount: state.words.length,
      words: state.words,
      remainingWords: state.words,
    } as T;
  }

  if (path === '/api/words/clear' && method === 'DELETE') {
    recordDeletedWordTombstones(state, state.words);
    state.words = [];
    saveState(state);
    return { ok: true } as T;
  }
  if (path === '/api/words/bulk-delete' && method === 'POST') {
    const idSet = new Set<number>(Array.isArray(body.ids) ? body.ids.map(Number) : []);
    const toDelete = state.words.filter((w) => idSet.has(w.id));
    recordDeletedWordTombstones(state, toDelete);
    state.words = state.words.filter((w) => !idSet.has(w.id));
    saveState(state);
    return { ok: true } as T;
  }
  if (path.startsWith('/api/words/') && method === 'PATCH') {
    const id = Number(path.split('/').pop());
    const idx = state.words.findIndex((w) => w.id === id);
    if (idx !== -1) {
      state.words[idx] = { ...state.words[idx], ...body, readingUk: '' };
      saveState(state);
      return state.words[idx] as T;
    }
    throw new Error('Слово не знайдено');
  }
  if (path.startsWith('/api/words/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    const toDelete = state.words.filter((w) => w.id === id);
    recordDeletedWordTombstones(state, toDelete);
    state.words = state.words.filter((w) => w.id !== id);
    saveState(state);
    return { ok: true } as T;
  }

  // Flashcards
  if (path === '/api/cards/due' && method === 'GET') {
    const now = Date.now();
    const due = state.words
      .filter((w) => !w.card?.due || new Date(w.card.due).getTime() <= now)
      .map((w) => ({
        word: { ...w, readingUk: '' },
        card: w.card || { due: new Date().toISOString(), scheduledDays: 0, reps: 0, lapses: 0 },
      }));
    return due as T;
  }
  if (path.startsWith('/api/cards/') && path.endsWith('/review') && method === 'POST') {
    const wordId = Number(path.split('/')[3]);
    const w = state.words.find((x) => x.id === wordId);
    if (!w) throw new Error('Картку не знайдено');
    const rating = Number(body.rating || 3);
    const days = rating === 1 ? 0 : rating === 2 ? 1 : rating === 3 ? 3 : 7;
    const nextDue = new Date(Date.now() + days * 86400000).toISOString();
    w.card = {
      due: nextDue,
      scheduledDays: days,
      reps: (w.card?.reps || 0) + 1,
      lapses: rating === 1 ? (w.card?.lapses || 0) + 1 : w.card?.lapses || 0,
      state: rating === 1 ? 3 : 2,
    };
    const ok = rating >= 2;
    if (!ok) {
      w.recentErrorDatesJson = [...(w.recentErrorDatesJson || []).slice(-14), today];
      w.needsReview = true;
    } else {
      const daysSet = new Set(w.correctDaysJson || []);
      daysSet.add(today);
      w.correctDaysJson = Array.from(daysSet);
      w.needsReview = false;
    }
    w.attemptHistoryJson = [
      ...(w.attemptHistoryJson || []).slice(-11),
      { date: today, exerciseType: 'flashcard', ok },
    ];
    w.status = rating === 1 ? 'не знаю' : rating >= 3 ? 'вивчила' : 'вчу';
    const doneTodayCount = countExercisesDoneOnDate(state.words, today);
    if (doneTodayCount > 0 && doneTodayCount % 5 === 0) {
      awardEventReward(
        state,
        `exbatch:${today}:${Math.floor(doneTodayCount / 5)}`,
        today,
        `Серія з ${doneTodayCount} повторень за день`,
        15,
        10,
        'completion'
      );
    } else {
      evaluateAndUnlockBadges(state, today);
    }
    saveState(state);
    return { card: w.card, word: w } as T;
  }

  if (path === '/api/lessons' && method === 'GET') return buildLessons(state) as T;
  if (path.startsWith('/api/lessons/') && path.endsWith('/complete') && method === 'POST') {
    const lessonId = Number(path.split('/')[3]);
    if (!state.completedLessonIds.includes(lessonId)) {
      state.completedLessonIds.push(lessonId);
    }
    const plan = ensureTodayPlan(state);
    plan.englishDone = true;
    awardEventReward(
      state,
      `lesson:${lessonId}`,
      today,
      `Завершено урок тижня №${lessonId}`,
      40,
      25,
      'milestone'
    );
    checkAndAwardPlanRewards(state, plan, today);
    saveState(state);
    return { englishDone: true } as T;
  }

  if (path === '/api/english/daily-pack' && method === 'GET') {
    return buildLocalDailyPack() as T;
  }

  if (path === '/api/exercises/attempt' && method === 'POST') {
    const wordId = typeof body.wordId === 'number' ? body.wordId : null;
    const isCorrect = Boolean(body.isCorrect);
    const exerciseType = String(body.exerciseType || 'practice');
    const userAnswer = typeof body.userAnswer === 'string' ? body.userAnswer.slice(0, 120) : undefined;
    if (wordId) {
      const w = state.words.find((x) => x.id === wordId);
      if (w) {
        if (!isCorrect) {
          w.status = 'не знаю';
          w.needsReview = true;
          w.recentErrorDatesJson = [...(w.recentErrorDatesJson || []).slice(-14), today];
          if (w.card) {
            w.card.lapses = (w.card.lapses || 0) + 1;
          }
        } else {
          const daysSet = new Set(w.correctDaysJson || []);
          daysSet.add(today);
          w.correctDaysJson = Array.from(daysSet);
          if (w.status === 'нове' || w.status === 'не знаю') {
            w.status = 'вчу';
            w.needsReview = false;
          }
        }
        w.attemptHistoryJson = [
          ...(w.attemptHistoryJson || []).slice(-11),
          { date: today, exerciseType, ok: isCorrect, ...(userAnswer ? { userAnswer } : {}) },
        ];
        const doneTodayCount = countExercisesDoneOnDate(state.words, today);
        if (doneTodayCount >= 10) {
          const plan = ensureTodayPlan(state);
          if (!plan.englishDone) {
            plan.englishDone = true;
            checkAndAwardPlanRewards(state, plan, today);
          }
        }
        if (doneTodayCount > 0 && doneTodayCount % 5 === 0) {
          awardEventReward(
            state,
            `exbatch:${today}:${Math.floor(doneTodayCount / 5)}`,
            today,
            `Практика слів (${doneTodayCount} за день)`,
            15,
            10,
            'completion'
          );
        } else {
          evaluateAndUnlockBadges(state, today);
        }
        saveState(state);
      }
    }
    return { ok: true } as T;
  }

  if (path === '/api/exercises/generate-passage' && method === 'POST') {
    const prioritized = sortWordsByPriority(state.words);
    const zeroReps = prioritized.filter((w) => getWordPracticeCount(w) === 0);
    const candidatePool = (zeroReps.length >= 4 ? zeroReps : prioritized).slice(0, 12);
    const latestFeedback = state.tutorFeedbacks?.[0] || null;
    const ruleSummaries = (latestFeedback?.rulesJson || []).slice(0, 4).map((r) => `${r.titleUk}: ${r.betterEn}`);
    const direction = body.direction === 'en_to_uk' ? 'en_to_uk' : 'uk_to_en';
    const topic = String(body.topic || 'Жива розмова та аргументація').trim();

    // Try Gemini AI first when configured
    try {
      const statusRes = await fetch('/api/ai/status');
      const ct = statusRes.headers.get('content-type') || '';
      if (statusRes.ok && ct.includes('application/json')) {
        const s = (await statusRes.json()) as { aiConfigured?: boolean };
        if (s.aiConfigured && candidatePool.length > 0) {
          const aiRes = await fetch('/api/ai/generate-passage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              words: candidatePool.slice(0, 6).map((w) => ({ en: w.en, uk: w.uk })),
              direction,
              topic,
              rules: ruleSummaries,
            }),
          });
          if (aiRes.ok) {
            const aiData = await aiRes.json();
            if (aiData?.idealEn && (aiData?.textUk || aiData?.textEn)) {
              return aiData as T;
            }
          }
        }
      }
    } catch {
      // fall back cleanly to verified matched frame builder
    }

    // Curated bilingual frames where EVERY listed usedWord literally exists inside idealEn & its meaning is in textUk
    const MATCHED_PASSAGE_FRAMES: Array<{
      keywords: string[];
      titleUk: string;
      titleEn: string;
      textUk: string;
      idealEn: string;
      usedWords: string[];
      notesUk: string;
    }> = [
      {
        keywords: ['panel', 'committee', 'gentle feedback', 'zone out', 'have no say in', 'feel out of place'],
        titleUk: 'Живий розбір після виступу',
        titleEn: 'Honest Review After the Pitch',
        textUk:
          'Коли комітет розпочав обговорення, я на мить почувалася не у своїй тарілці, бо здавалося, ніби не маю права голосу в остаточному рішенні. Проте замість жорсткої критики журі дало мені делікатний зворотний зв’язок, який допоміг не відволіктися на другорядні деталі й зосередитися на головній думці.',
        idealEn:
          'When the committee started the discussion, I briefly felt out of place because it seemed I would have no say in the final decision. However, instead of harsh criticism, the panel gave me gentle feedback that helped me not to zone out over minor details and stay focused on the core point.',
        usedWords: ['committee', 'feel out of place', 'have no say in', 'panel', 'gentle feedback', 'zone out'],
        notesUk: 'Зверни увагу на артиклі the committee / the panel, незлічуваний зворотний зв’язок (gentle feedback без a) та інфінітив.',
      },
      {
        keywords: ['be open about', 'turn a blind eye to', 'stand my ground', 'keep my cool', 'in hindsight'],
        titleUk: 'Складна розмова й позиція',
        titleEn: 'Standing Your Ground Calmly',
        textUk:
          'Оглядаючись назад, я розумію, що варто було відкрито говорити про наші сумніви з першого дня, а не закривати очі на дрібні суперечності. Навіть коли дискусія стала напруженою, мені вдалося зберегти спокій і впевнено відстояти свою позицію перед усією командою.',
        idealEn:
          'In hindsight, we should have been open about our doubts from day one instead of turning a blind eye to small contradictions. Even when the discussion grew tense, I managed to keep my cool and stand my ground in front of the whole team.',
        usedWords: ['in hindsight', 'be open about', 'turn a blind eye to', 'keep my cool', 'stand my ground'],
        notesUk: 'У конструкції should have + V3 передаємо жаль про минуле; замість "of" після instead обов’язковий герундій (turning).',
      },
      {
        keywords: ['dodge the question', 'back up a claim', 'rely on', 'on balance', 'concise'],
        titleUk: 'Переконливі аргументи в дебатах',
        titleEn: 'Clear Evidence Over Slogans',
        textUk:
          'Якщо зважити всі аргументи, стислий і чесний виступ завжди звучить переконливіше за спробу ухилитися від прямого запитання. Досвідчені мовці покладаються на перевірені факти, щоб підкріпити кожне своє твердження конкретним прикладом.',
        idealEn:
          'On balance, a concise and honest speech always sounds more convincing than trying to dodge the question. Experienced speakers rely on verified facts to back up a claim with a concrete example.',
        usedWords: ['on balance', 'concise', 'dodge the question', 'rely on', 'back up a claim'],
        notesUk: 'Пам’ятай: rely ON (ніколи from!), after "trying" ставимо to dodge.',
      },
      {
        keywords: ['open up', 'come across as', 'read between the lines', 'drift apart', 'in the long run'],
        titleUk: 'Підтекст у стосунках',
        titleEn: 'Reading Between the Lines',
        textUk:
          'Іноді близькі люди поступово віддаляються одне від одного лише тому, що бояться відверто відкритися й поділитися втомою. Якщо навчитися читати між рядків, ти перестаєш справляти враження байдужої людини й у довгостроковій перспективі зміцнюєш довіру.',
        idealEn:
          'Sometimes close friends gradually drift apart simply because they are afraid to open up and share their exhaustion. If you learn to read between the lines, you stop coming across as indifferent and build deeper trust in the long run.',
        usedWords: ['drift apart', 'open up', 'read between the lines', 'come across as', 'in the long run'],
        notesUk: 'Після stop ставимо герундій (stop coming across as); після afraid — of або інфінітив.',
      },
    ];

    const dictCanons = new Set(state.words.map((w) => canonicalWordKey(w.en)));
    let bestFrame = MATCHED_PASSAGE_FRAMES[0];
    let bestHits = -1;
    for (const frame of MATCHED_PASSAGE_FRAMES) {
      const hits = frame.usedWords.filter((uw) => dictCanons.has(canonicalWordKey(uw))).length;
      if (hits > bestHits) {
        bestHits = hits;
        bestFrame = frame;
      }
    }

    // If user's dictionary has enough words matching a curated frame (>= 2), filter usedWords to ONLY those in idealEn
    if (bestHits >= 2) {
      const lowerIdeal = bestFrame.idealEn.toLowerCase();
      const matchedInIdeal = bestFrame.usedWords.filter((uw) =>
        lowerIdeal.includes(uw.toLowerCase().replace(/^to\s+/i, ''))
      );
      if (direction === 'en_to_uk') {
        return {
          titleEn: bestFrame.titleEn,
          textEn: bestFrame.idealEn,
          usedWords: matchedInIdeal,
        } as T;
      }
      return {
        titleUk: bestFrame.titleUk,
        textUk: bestFrame.textUk,
        usedWords: matchedInIdeal,
        idealEn: bestFrame.idealEn,
        notesUk: bestFrame.notesUk,
      } as T;
    }

    // Dynamic fallback constructed directly from the user's actual priority (0-rep first) words!
    const picked = candidatePool.slice(0, 4);
    if (picked.length > 0) {
      const w0 = picked[0];
      const w1 = picked[1] || picked[0];
      const w2 = picked[2] || picked[0];
      const cleanEn = (en: string) => en.trim().replace(/^to\s+/i, '');
      const cleanUk = (uk: string) => uk.split(/[;,/]/)[0]?.trim() || uk.trim();

      const dynamicUk = `Під час сьогоднішньої розмови про тему «${topic}» ми звернули увагу на поняття «${cleanUk(w0.uk)}» та зрозуміли, наскільки важливо не забувати про «${cleanUk(w1.uk)}». Хоча раніше ми уникали складних формулювань, зараз «${cleanUk(w2.uk)}» допомагає висловлюватися значно точніше.`;
      const dynamicEn = `During today's conversation about ${topic.toLowerCase()}, we focused on "${cleanEn(w0.en)}" and realized how important it is to keep "${cleanEn(w1.en)}" in mind. Although we used to avoid complex phrasing, "${cleanEn(w2.en)}" now helps us express ourselves much more accurately.`;
      const actuallyUsed = Array.from(new Set([w0.en, w1.en, w2.en]));

      if (direction === 'en_to_uk') {
        return {
          titleEn: topic,
          textEn: dynamicEn,
          usedWords: actuallyUsed,
        } as T;
      }
      return {
        titleUk: `Практика слів із твого словника: ${topic}`,
        textUk: dynamicUk,
        usedWords: actuallyUsed,
        idealEn: dynamicEn,
        notesUk: 'Усі виділені слова вплетені безпосередньо у зміст тексту.',
      } as T;
    }

    return {
      titleUk: bestFrame.titleUk,
      textUk: bestFrame.textUk,
      usedWords: bestFrame.usedWords,
      idealEn: bestFrame.idealEn,
      notesUk: bestFrame.notesUk,
    } as T;
  }

  if (path === '/api/exercises/check-translation' && method === 'POST') {
    const sourceText = String(body.sourceText || '').trim();
    const userTranslation = String(body.userTranslation || '').trim();
    const idealEn = String(body.idealEn || '').trim();
    const disagreeReason = String(body.disagreeReason || '').trim();

    try {
      const statusRes = await fetch('/api/ai/status');
      const ct = statusRes.headers.get('content-type') || '';
      if (statusRes.ok && ct.includes('application/json')) {
        const s = (await statusRes.json()) as { aiConfigured?: boolean };
        if (s.aiConfigured) {
          const aiRes = await fetch('/api/ai/check-translation', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sourceText, userTranslation, idealEn, disagreeReason }),
          });
          if (aiRes.ok) {
            return (await aiRes.json()) as T;
          }
        }
      }
    } catch {
      // local evaluation fallback
    }

    const userLower = userTranslation.toLowerCase();
    const idealLower = idealEn.toLowerCase();
    const normalize = (s: string) =>
      s
        .toLowerCase()
        .replace(/[’`]/g, "'")
        .replace(/[.?!,;:"()]+/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    const isVeryClose = Boolean(idealEn) && normalize(userTranslation) === normalize(idealEn);

    const usedWordsList = Array.isArray(body.usedWords) ? (body.usedWords as string[]) : [];
    const matchedUsed = usedWordsList.filter((w) => {
      const clean = w.toLowerCase().replace(/^to\s+/i, '').trim();
      const stem = clean.split(' ')[0]?.replace(/[^a-z]/g, '') || clean;
      return userLower.includes(clean) || (stem.length >= 4 && userLower.includes(stem));
    });
    const missedUsed = usedWordsList.filter((w) => !matchedUsed.includes(w));

    const summary = isVeryClose
      ? 'Чудово! Переклад практично збігається з еталонним варіантом.'
      : usedWordsList.length > 0
        ? `Використано ключових слів: ${matchedUsed.length} з ${usedWordsList.length}.${missedUsed.length > 0 ? ` Можна підсилити переклад виразами: ${missedUsed.join(', ')}.` : ' Усі потрібні вирази на місці!'}`
        : 'Порівняй свій варіант із запропонованою корекцією: зверни увагу на прийменники, артиклі та узгодження часів.';

    return {
      overallSummaryUk: summary,
      sentences: [
        {
          status: isVeryClose ? 'green' : missedUsed.length === 0 && userTranslation.length > 20 ? 'blue' : 'yellow',
          original: userTranslation,
          correction: idealEn || userTranslation,
          explanation_uk: isVeryClose
            ? 'Точна граматика та лексика.'
            : missedUsed.length > 0 && idealLower
              ? `У своєму варіанті спробуй вжити: ${missedUsed.join(', ')}. Також звір прийменники й артиклі.`
              : 'Перевір узгодження часів, прийменники й артиклі у порівнянні з корекцією.',
          rule: 'Точність лексики, артиклів і часів',
          alternatives: idealEn ? [idealEn] : [],
        },
      ],
    } as T;
  }

  if (path === '/api/exercises/generate-question-drill' && method === 'POST') {
    const prioritized = sortWordsByPriority(state.words);
    const zeroReps = prioritized.filter((w) => getWordPracticeCount(w) === 0);
    const sourcePool = zeroReps.length >= 6 ? zeroReps : prioritized;
    const latestFeedback = state.tutorFeedbacks?.[0] || null;
    const ruleSummaries = (latestFeedback?.rulesJson || []).slice(0, 5).map((r) => `${r.titleUk}: ${r.betterEn}`);

    // Try Gemini AI for fresh 6 questions matched to user dictionary
    try {
      const statusRes = await fetch('/api/ai/status');
      const ct = statusRes.headers.get('content-type') || '';
      if (statusRes.ok && ct.includes('application/json')) {
        const s = (await statusRes.json()) as { aiConfigured?: boolean };
        if (s.aiConfigured && sourcePool.length > 0) {
          const aiRes = await fetch('/api/ai/generate-question-drill', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              words: sourcePool.slice(0, 12).map((w) => ({ en: w.en, uk: w.uk })),
              rules: ruleSummaries,
            }),
          });
          if (aiRes.ok) {
            const aiData = (await aiRes.json()) as { items?: QuestionDrillItem[] };
            if (Array.isArray(aiData?.items) && aiData.items.length >= 6) {
              return { items: aiData.items.slice(0, 6) } as T;
            }
          }
        }
      }
    } catch {
      // fall back cleanly to matched curated + dynamic question drills
    }

    // Rich curated bank where EVERY hintWord literally exists in idealEn and its Ukrainian meaning is inside promptUk
    const CURATED_QUESTION_FRAMES: QuestionDrillItem[] = [
      {
        id: 'lq_panel',
        promptUk: 'Чи не здається тобі, що журі очікувало від нас набагато лаконічнішої відповіді?',
        hintWords: ['panel', 'concise'],
        grammarFocusUk: 'Заперечне питання + порівняння',
        idealEn: "Don't you think the panel expected a much more concise answer from us?",
        ruleUk: 'У заперечному питанні ставимо Don’t you think + прямий порядок слів у підрядній частині.',
      },
      {
        id: 'lq_committee',
        promptUk: 'Ти знаєш, чому комітет вирішив скасувати письмові іспити цього року?',
        hintWords: ['committee', 'abolish'],
        grammarFocusUk: 'Непряме питання з Why',
        idealEn: 'Do you know why the committee decided to abolish written exams this year?',
        ruleUk: 'Після Do you know why... вживається прямий порядок слів (the committee decided, без did).',
      },
      {
        id: 'lq_blind_eye',
        promptUk: 'Як довго адміністрація закриватиме очі на ці затримки з оцінюванням?',
        hintWords: ['turn a blind eye to'],
        grammarFocusUk: 'Питання у Future Continuous / Simple',
        idealEn: 'How long will the administration keep turning a blind eye to these grading delays?',
        ruleUk: 'Ідіома turn a blind eye to вимагає прийменника to перед проблемою.',
      },
      {
        id: 'lq_rely',
        promptUk: 'Чи не підкажеш, на які саме докази ти покладаєшся у своєму аргументі?',
        hintWords: ['rely on'],
        grammarFocusUk: 'Непряме питання + прийменник у кінці',
        idealEn: 'Could you tell me what evidence you rely on in your argument?',
        ruleUk: 'Прийменник on після rely залишається на своєму місці в непрямому питанні (без from!).',
      },
      {
        id: 'lq_dodge',
        promptUk: 'Чому речник знову ухиляється від прямого запитання замість відкритої відповіді?',
        hintWords: ['dodge the question'],
        grammarFocusUk: 'Питання в Present Continuous + instead of + V-ing',
        idealEn: 'Why is the spokesperson dodging the question again instead of giving an open answer?',
        ruleUk: 'Після instead of дієслово завжди стоїть у формі -ing.',
      },
      {
        id: 'lq_zone_out',
        promptUk: 'Ти також інколи відволікаєшся, коли обговорення стає занадто розтягнутим?',
        hintWords: ['zone out', 'long-winded'],
        grammarFocusUk: 'Загальне питання + часова підрядна',
        idealEn: 'Do you also zone out sometimes when a discussion gets too long-winded?',
        ruleUk: 'Зверни увагу на фразове дієслово zone out та порядок слів у питанні.',
      },
      {
        id: 'lq_out_of_place',
        promptUk: 'Хіба ти не почувалася не у своїй тарілці, коли всі вже знали правила заздалегідь?',
        hintWords: ['feel out of place'],
        grammarFocusUk: 'Заперечне питання в Past Simple',
        idealEn: "Didn't you feel out of place when everyone already knew the rules in advance?",
        ruleUk: 'У заперечному питанні в минулому ставимо Didn’t you + базове дієслово feel.',
      },
      {
        id: 'lq_open_up',
        promptUk: 'Що саме допомогло їй нарешті відкритися й чесно розповісти про свої сумніви?',
        hintWords: ['open up'],
        grammarFocusUk: 'Питання до підмета (Who/What)',
        idealEn: 'What helped her finally open up and speak honestly about her doubts?',
        ruleUk: 'У питанні до підмета (What helped...) допоміжне did не ставимо.',
      },
      {
        id: 'lq_stand_ground',
        promptUk: 'Чи варто було їй так жорстко стояти на своєму на вчорашній зустрічі?',
        hintWords: ['stand her ground'],
        grammarFocusUk: 'Минула доцільність (Should she have...)',
        idealEn: 'Should she have stood her ground so firmly at yesterday’s meeting?',
        ruleUk: 'Для оцінки минулого вчинку вживаємо Should she have + V3 (stand → stood).',
      },
      {
        id: 'lq_hindsight',
        promptUk: 'Оглядаючись назад, чи змінила б ти свій підхід до першого сценарію?',
        hintWords: ['in hindsight'],
        grammarFocusUk: 'Умовне питання 2/3 типу',
        idealEn: 'In hindsight, would you have changed your approach to the first script?',
        ruleUk: 'У питанні про зміну минулого рішення вживаємо would you have + V3.',
      },
    ];

    const dictCanons = new Set(state.words.map((w) => canonicalWordKey(w.en)));
    const scoredCurated = CURATED_QUESTION_FRAMES.map((q) => {
      const hits = q.hintWords.filter((hw) => dictCanons.has(canonicalWordKey(hw))).length;
      return { q, hits };
    }).sort((a, b) => b.hits - a.hits);

    const selected: QuestionDrillItem[] = [];
    const offset = Math.floor(Math.random() * 3);
    const pool = [...scoredCurated.slice(offset), ...scoredCurated.slice(0, offset)];
    for (const item of pool) {
      if (selected.length >= 4) break;
      selected.push(item.q);
    }

    // Add 2+ dynamic questions constructed straight from the user's 0-rep dictionary words
    const usedInCurated = new Set(selected.flatMap((q) => q.hintWords.map((h) => canonicalWordKey(h))));
    const extraWords = sourcePool.filter((w) => !usedInCurated.has(canonicalWordKey(w.en))).slice(0, 4);
    extraWords.forEach((w, idx) => {
      if (selected.length >= 6) return;
      const cleanEn = w.en.trim().replace(/^to\s+/i, '');
      const cleanUk = w.uk.split(/[;,/]/)[0]?.trim() || w.uk.trim();
      if (idx % 2 === 0) {
        selected.push({
          id: `dyn_q_${w.id}_${idx}`,
          promptUk: `Чи не підкажеш, чому у цій розмові так важливо пам’ятати про «${cleanUk}»?`,
          hintWords: [w.en],
          grammarFocusUk: 'Непряме запитання (Could you tell me why...)',
          idealEn: `Could you tell me why it is so important to remember "${cleanEn}" in this conversation?`,
          ruleUk: `У непрямому питанні після why зберігаємо прямий порядок слів (it is). Ключовий вираз: ${w.en}.`,
        });
      } else {
        selected.push({
          id: `dyn_q_${w.id}_${idx}`,
          promptUk: `Хіба ти не помітила, як часто зараз ідеться про «${cleanUk}» у живих дискусіях?`,
          hintWords: [w.en],
          grammarFocusUk: 'Заперечне запитання в Present Perfect',
          idealEn: `Haven't you noticed how often "${cleanEn}" comes up in real discussions nowadays?`,
          ruleUk: `У непрямій частині після how often ставимо прямий порядок слів. Ключовий вираз: ${w.en}.`,
        });
      }
    });

    // Guarantee at least 6 items
    for (const item of scoredCurated) {
      if (selected.length >= 6) break;
      if (!selected.some((s) => s.id === item.q.id)) selected.push(item.q);
    }

    return { items: selected.slice(0, 6) } as T;
  }

  if (path === '/api/exercises/check-question' && method === 'POST') {
    const promptUk = String(body.promptUk || '').trim();
    const userAnswer = String(body.userAnswer || '').trim();
    const idealEn = String(body.idealEn || '').trim();
    const grammarFocusUk = String(body.grammarFocusUk || '').trim();

    try {
      const statusRes = await fetch('/api/ai/status');
      const ct = statusRes.headers.get('content-type') || '';
      if (statusRes.ok && ct.includes('application/json')) {
        const s = (await statusRes.json()) as { aiConfigured?: boolean };
        if (s.aiConfigured) {
          const aiRes = await fetch('/api/ai/check-question', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ promptUk, userAnswer, idealEn, grammarFocusUk }),
          });
          if (aiRes.ok) {
            return (await aiRes.json()) as T;
          }
        }
      }
    } catch {
      // local fallback
    }

    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/[’`]/g, "'")
        .replace(/\bdo not\b/g, "don't")
        .replace(/\bdoes not\b/g, "doesn't")
        .replace(/\bdid not\b/g, "didn't")
        .replace(/\bhave not\b/g, "haven't")
        .replace(/\bhas not\b/g, "hasn't")
        .replace(/\bwould not\b/g, "wouldn't")
        .replace(/[.?!,"()]+/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    const exact = norm(userAnswer) === norm(idealEn);
    const res: SingleTranslationCheckResult = {
      isCorrect: exact,
      correctedEn: idealEn,
      explanationUk: exact
        ? 'Ідеально! Правильний порядок слів, лексика і граматика питання.'
        : `Еталонний варіант: «${idealEn}». Перевір допоміжне дієслово, прямий порядок слів у непрямих питаннях та прийменники.`,
      ruleUk: grammarFocusUk || 'Структура англійського запитання',
      alternatives: [idealEn],
    };
    return res as T;
  }

  if (path === '/api/exercises/generate-phrase-drill' && method === 'POST') {
    const userPhrases = state.words
      .filter((w) => w.en.includes(' '))
      .map(
        (w, i): PhraseDrillItem => ({
          id: `up_${i}`,
          phraseEn: w.en,
          ipa: w.ipa || '',
          readingUk: '',
          meaningUk: w.uk,
          situationUk: 'Фраза з твого словника / фідбеку репетитора',
          promptUk: `Переклади з цією фразою: «У цьому обговоренні важливо врахувати "${w.uk}"»`,
          idealEn: `In this discussion, it is important to keep "${w.en}" in mind.`,
          usageNoteUk: 'Перевір точний прийменник у фразі.',
          fromUserDictionary: true,
        })
      );
    const defaults: PhraseDrillItem[] = [
      {
        id: 'lp_1',
        phraseEn: 'be at odds with',
        ipa: '/bi æt ɒdz wɪð/',
        readingUk: '',
        meaningUk: 'суперечити, розходитися в поглядах',
        situationUk: 'Дебати та рецензії',
        promptUk: 'Його нова позиція повністю суперечить попереднім заявам.',
        idealEn: 'His new stance is completely at odds with his previous statements.',
        usageNoteUk: 'Обов’язковий прийменник with.',
        fromUserDictionary: false,
      },
      {
        id: 'lp_2',
        phraseEn: 'read between the lines',
        ipa: '/riːd bɪˈtwiːn ðə laɪnz/',
        readingUk: '',
        meaningUk: 'читати між рядків',
        situationUk: 'Аналіз фільмів і діалогів',
        promptUk: 'Щоб зрозуміти підтекст цієї сцени, доведеться читати між рядків.',
        idealEn: 'To grasp the subtext of this scene, you have to read between the lines.',
        usageNoteUk: 'Артикль the перед lines обов’язковий.',
        fromUserDictionary: false,
      },
    ];
    const items: PhraseDrillItem[] = userPhrases.length >= 5 ? userPhrases : [...userPhrases, ...defaults];
    return { items } as T;
  }

  if (path === '/api/exercises/check-phrase' && method === 'POST') {
    const userAnswer = String(body.userAnswer || '').trim();
    const idealEn = String(body.idealEn || '').trim();
    const exact = userAnswer.toLowerCase().replace(/[.?!]+$/, '') === idealEn.toLowerCase().replace(/[.?!]+$/, '');
    return {
      isCorrect: exact,
      correctedEn: idealEn,
      explanationUk: exact
        ? 'Чудово! Фраза вжита природно та точно.'
        : `Еталонний варіант: «${idealEn}». Перевір, чи збережено точний прийменник і граматичну форму фрази.`,
      ruleUk: body.phraseEn || 'Сталі фрази та прийменники',
      alternatives: [idealEn],
    } as T;
  }

  if (path === '/api/tutor-feedback' && method === 'GET') {
    return (state.tutorFeedbacks || []) as T;
  }
  if (path === '/api/tutor-feedback' && method === 'POST') {
    const rawText = String(body.rawText || '').trim();
    const fileName = typeof body.fileName === 'string' ? body.fileName.trim() : undefined;
    const result = applyLocalTutorFeedback(state, rawText, today, fileName);

    // Automatically find & add missing Ukrainian translations for any newly added / missing words
    const missingTargets = state.words.filter((w) => isMissingUkTranslation(w.uk)).slice(0, 40);
    if (missingTargets.length > 0) {
      const batchSize = 5;
      for (let i = 0; i < missingTargets.length; i += batchSize) {
        const chunk = missingTargets.slice(i, i + batchSize);
        const translations = await Promise.all(chunk.map((w) => findUkTranslation(w.en)));
        chunk.forEach((w, idx) => {
          const tr = translations[idx];
          if (tr) {
            w.uk = tr;
            w.needsReview = false;
            if (Array.isArray(w.examplesJson) && w.examplesJson.length > 0 && !w.examplesJson[0].uk) {
              w.examplesJson = w.examplesJson.map((ex, exIdx) =>
                exIdx === 0 && !ex.uk ? { ...ex, uk: tr } : ex
              );
            }
            const addedEntry = result.addedWords.find(
              (a) => normalizeWordLookupKey(a.en) === normalizeWordLookupKey(w.en)
            );
            if (addedEntry) {
              addedEntry.uk = tr;
            }
            if (result.feedback?.wordsToAddJson) {
              const fbEntry = result.feedback.wordsToAddJson.find(
                (a) => normalizeWordLookupKey(a.en) === normalizeWordLookupKey(w.en)
              );
              if (fbEntry) fbEntry.uk = tr;
            }
          }
        });
      }
    }

    saveState(state);
    return result as T;
  }
  if (path.startsWith('/api/tutor-feedback/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    state.tutorFeedbacks = (state.tutorFeedbacks || []).filter((f) => f.id !== id);
    saveState(state);
    return { ok: true } as T;
  }

  if (path === '/api/screenwriting' && method === 'GET') {
    const watchedFilms = state.user.watchedFilmsJson || [];
    const watchedSet = new Set(watchedFilms.map((f) => f.trim().toLowerCase()));
    const recommendedFilms = RECOMMENDED_FILMS_TO_WATCH.filter(
      (f) => !watchedSet.has(f.title.trim().toLowerCase())
    ).slice(0, 8);
    const todayNotes = state.screenplayNotes.filter((n) => n.date === today);
    const writingLogs = state.screenwritingLogs || [];
    const todayLogsPages = writingLogs
      .filter((l) => l.date === today)
      .reduce((sum, l) => sum + (Number(l.pagesWritten) || 0), 0);
    const savedDaily = state.screenwritingDaily?.[today];
    const pagesToday =
      savedDaily?.pagesWritten !== undefined
        ? savedDaily.pagesWritten
        : todayLogsPages + todayNotes.reduce((sum, n) => sum + (Number(n.pagesWritten) || 0), 0);
    const totalPagesWritten = writingLogs.reduce((sum, l) => sum + (Number(l.pagesWritten) || 0), 0);
    const todayPlan = ensureTodayPlan(state);

    return {
      recommendedFilms,
      watchedFilms,
      analysisNotes: state.screenplayNotes,
      writingLogs,
      totalPagesWritten,
      storyIdeas: state.storyIdeas || [],
      todayChecklist: {
        date: today,
        didWriteToday: savedDaily?.didWriteToday ?? (todayPlan.scriptDone || pagesToday > 0),
        analyzedAndRead: savedDaily?.analyzedAndRead ?? (todayPlan.scriptDone || todayNotes.length > 0),
        pagesWritten: pagesToday,
        scriptDone: todayPlan.scriptDone,
      },
    } as T;
  }
  if (path === '/api/screenwriting/watch-film' && method === 'POST') {
    const filmTitle = String(body.filmTitle || '').trim();
    const currentWatched = state.user.watchedFilmsJson || [];
    const nextWatched = currentWatched.some((f) => f.toLowerCase() === filmTitle.toLowerCase())
      ? currentWatched
      : [...currentWatched, filmTitle];
    state.user.watchedFilmsJson = nextWatched;
    saveState(state);
    const watchedSet = new Set(nextWatched.map((f) => f.trim().toLowerCase()));
    const recommendedFilms = RECOMMENDED_FILMS_TO_WATCH.filter(
      (f) => !watchedSet.has(f.title.trim().toLowerCase())
    ).slice(0, 8);
    return { watchedFilms: nextWatched, recommendedFilms } as T;
  }
  if (path === '/api/screenwriting/daily-check' && method === 'POST') {
    const pagesWritten = Math.max(0, Number(body.pagesWritten || 0));
    const didWriteToday = Boolean(body.didWriteToday);
    const analyzedAndRead = Boolean(body.analyzedAndRead);
    if (!state.screenwritingDaily) state.screenwritingDaily = {};
    state.screenwritingDaily[today] = { didWriteToday, analyzedAndRead, pagesWritten };
    const plan = ensureTodayPlan(state);
    plan.scriptDone =
      typeof body.done === 'boolean'
        ? body.done
        : (didWriteToday && analyzedAndRead && pagesWritten >= 5);
    checkAndAwardPlanRewards(state, plan, today);
    saveState(state);
    return { plan, pagesWritten, didWriteToday, analyzedAndRead } as T;
  }
  if (path === '/api/screenwriting/writing-log' && method === 'POST') {
    const pagesWritten = Math.max(0, Number(body.pagesWritten || 0));
    const logDate = String(body.date || today).trim() || today;
    const projectOrScene = String(body.projectOrScene || '').trim() || 'Щоденні сторінки';
    const whatWorkedUk = String(body.whatWorkedUk || '').trim();
    const whatDidNotWorkUk = String(body.whatDidNotWorkUk || '').trim();
    const proudOfUk = String(body.proudOfUk || '').trim();
    const ideasUk = String(body.ideasUk || '').trim();
    const questionAnswersJson =
      body.questionAnswersJson && typeof body.questionAnswersJson === 'object'
        ? (body.questionAnswersJson as Record<string, string>)
        : null;

    const created: ScreenwritingLogItem = {
      id: ++state.nextId,
      date: logDate,
      projectOrScene,
      pagesWritten,
      whatWorkedUk,
      whatDidNotWorkUk,
      proudOfUk,
      ideasUk,
      questionAnswersJson,
      createdAt: new Date().toISOString(),
    };
    state.screenwritingLogs = [created, ...(state.screenwritingLogs || [])];

    if (!state.screenwritingDaily) state.screenwritingDaily = {};
    const dateLogsPages = state.screenwritingLogs
      .filter((l) => l.date === logDate)
      .reduce((sum, l) => sum + (Number(l.pagesWritten) || 0), 0);
    const prevDaily = state.screenwritingDaily[logDate];
    state.screenwritingDaily[logDate] = {
      didWriteToday: dateLogsPages > 0 || Boolean(prevDaily?.didWriteToday),
      analyzedAndRead: Boolean(prevDaily?.analyzedAndRead),
      pagesWritten: dateLogsPages,
    };

    if (logDate === today) {
      const plan = ensureTodayPlan(state);
      if (state.screenwritingDaily[today].analyzedAndRead && dateLogsPages >= 5) {
        plan.scriptDone = true;
      }
      checkAndAwardPlanRewards(state, plan, today);
      awardEventReward(
        state,
        `screenwriting_log:${today}`,
        today,
        `Сценаристика: запис письма (${dateLogsPages} стор.)`,
        15,
        8,
        'completion'
      );
    }

    const summaryParts = [
      `Фактично написано: ${pagesWritten} стор.`,
      whatWorkedUk ? `Що вийшло: ${whatWorkedUk}` : '',
      whatDidNotWorkUk ? `Що не вийшло: ${whatDidNotWorkUk}` : '',
      proudOfUk ? `Чим пишаюся: ${proudOfUk}` : '',
      ideasUk ? `Ідеї: ${ideasUk}` : '',
    ].filter(Boolean);
    state.notes.unshift({
      id: ++state.nextId,
      date: logDate,
      track: 'screenwriting',
      title: `Сценарій: ${projectOrScene} (${pagesWritten} стор.)`,
      content: summaryParts.join('\n\n'),
    });

    saveState(state);
    return created as T;
  }
  if (path.startsWith('/api/screenwriting/writing-log/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    const target = (state.screenwritingLogs || []).find((l) => l.id === id);
    state.screenwritingLogs = (state.screenwritingLogs || []).filter((l) => l.id !== id);
    if (target) {
      const remainingPages = state.screenwritingLogs
        .filter((l) => l.date === target.date)
        .reduce((sum, l) => sum + (Number(l.pagesWritten) || 0), 0);
      if (!state.screenwritingDaily) state.screenwritingDaily = {};
      const prevDaily = state.screenwritingDaily[target.date];
      state.screenwritingDaily[target.date] = {
        didWriteToday: remainingPages > 0,
        analyzedAndRead: Boolean(prevDaily?.analyzedAndRead),
        pagesWritten: remainingPages,
      };
      if (target.date === today) {
        const plan = ensureTodayPlan(state);
        if (remainingPages < 5) {
          plan.scriptDone = false;
        }
      }
    }
    saveState(state);
    return { ok: true } as T;
  }
  if (path === '/api/screenwriting/analysis-note' && method === 'POST') {
    const answersJson =
      body.answersJson && typeof body.answersJson === 'object' ? body.answersJson : null;
    const rawObs = String(body.observations || '').trim();
    const builtFromAnswers = answersJson
      ? Object.values(answersJson as Record<string, string>)
          .map((v) => String(v || '').trim())
          .filter(Boolean)
          .join('\n\n')
      : '';
    const observations = rawObs || builtFromAnswers;
    const pagesWritten = Math.max(0, Number(body.pagesWritten || 0));
    const created: ScreenplayAnalysisNoteItem = {
      id: ++state.nextId,
      filmTitle: String(body.filmTitle || '').trim(),
      date: body.date || today,
      observations,
      keyTakeaway: body.keyTakeaway || null,
      answersJson,
      pagesWritten,
      didWriteToday: Boolean(body.didWriteToday ?? pagesWritten >= 5),
      analyzedAndRead: Boolean(body.analyzedAndRead ?? true),
      createdAt: new Date().toISOString(),
    };
    state.screenplayNotes.unshift(created);
    const plan = ensureTodayPlan(state);
    plan.scriptDone = true;
    checkAndAwardPlanRewards(state, plan, today);
    state.notes.unshift({
      id: ++state.nextId,
      date: created.date,
      track: 'screenwriting',
      title: `Сценарій: ${created.filmTitle}${pagesWritten ? ` (${pagesWritten} стор.)` : ''}`,
      content: `${created.observations}${created.keyTakeaway ? `\n\nГоловний інсайт: ${created.keyTakeaway}` : ''}`,
    });
    saveState(state);
    return created as T;
  }
  if (path.startsWith('/api/screenwriting/analysis-note/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    state.screenplayNotes = state.screenplayNotes.filter((n) => n.id !== id);
    saveState(state);
    return { ok: true } as T;
  }

  // Story Ideas ("Мої ідеї")
  if (path === '/api/story-ideas' && method === 'GET') {
    return (state.storyIdeas || []) as T;
  }
  if (path === '/api/story-ideas' && method === 'POST') {
    const idea: StoryIdeaItem = {
      id: ++state.nextId,
      title: String(body.title || '').trim(),
      shortPlot: String(body.shortPlot || '').trim(),
      genreOrFormat: body.genreOrFormat ? String(body.genreOrFormat).trim() : null,
      notes: body.notes ? String(body.notes).trim() : null,
      status: String(body.status || 'нова'),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.storyIdeas = [idea, ...(state.storyIdeas || [])];
    saveState(state);
    return idea as T;
  }
  if (path.startsWith('/api/story-ideas/') && method === 'PATCH') {
    const id = Number(path.split('/').pop());
    const idx = (state.storyIdeas || []).findIndex((x) => x.id === id);
    if (idx !== -1 && state.storyIdeas) {
      state.storyIdeas[idx] = {
        ...state.storyIdeas[idx],
        ...body,
        updatedAt: new Date().toISOString(),
      };
      saveState(state);
      return state.storyIdeas[idx] as T;
    }
    throw new Error('Ідею не знайдено');
  }
  if (path.startsWith('/api/story-ideas/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    state.storyIdeas = (state.storyIdeas || []).filter((x) => x.id !== id);
    saveState(state);
    return { ok: true } as T;
  }

  // Notes
  if (path === '/api/notes' && method === 'GET') return state.notes as T;
  if (path === '/api/notes' && method === 'POST') {
    const created: LocalNoteItem = {
      id: ++state.nextId,
      date: body.date || today,
      track: body.track || 'general',
      title: body.title || null,
      content: String(body.content || '').trim(),
    };
    state.notes.unshift(created);
    saveState(state);
    return created as T;
  }
  if (path.startsWith('/api/notes/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    state.notes = state.notes.filter((n) => n.id !== id);
    saveState(state);
    return { ok: true } as T;
  }

  if (path === '/api/mistakes' && method === 'GET') return state.mistakes as T;
  if (path === '/api/mistakes' && method === 'POST') {
    const created: LocalMistakeItem = {
      id: ++state.nextId,
      originalText: String(body.originalText || 'Типова помилка у вправі'),
      userFragment: String(body.userFragment || '').trim(),
      correction: String(body.correction || '').trim(),
      explanationUk: String(body.explanationUk || '').trim(),
      ruleUk: String(body.ruleUk || '').trim(),
      resolved: false,
      createdAt: new Date().toISOString(),
    };
    if (
      created.userFragment &&
      !state.mistakes.some(
        (m) =>
          m.userFragment.trim().toLowerCase() === created.userFragment.toLowerCase() &&
          m.correction.trim().toLowerCase() === created.correction.toLowerCase()
      )
    ) {
      state.mistakes.unshift(created);
      saveState(state);
    }
    return created as T;
  }
  if (path.startsWith('/api/mistakes/') && method === 'PATCH') {
    const id = Number(path.split('/').pop());
    const idx = state.mistakes.findIndex((m) => m.id === id);
    if (idx !== -1) {
      state.mistakes[idx] = {
        ...state.mistakes[idx],
        resolved: typeof body.resolved === 'boolean' ? body.resolved : !state.mistakes[idx].resolved,
      };
      saveState(state);
      return state.mistakes[idx] as T;
    }
    throw new Error('Помилку не знайдено');
  }
  if (path === '/api/progress' && method === 'GET') {
    const weekCutoff = shiftIsoDate(today, -6);
    const newWordsWeek = state.words.filter((w) => {
      const createdDay = w.createdAt ? w.createdAt.slice(0, 10) : '';
      return createdDay >= weekCutoff && createdDay <= today;
    }).length;
    return {
      today,
      plans: state.plans,
      statusCounts: {
        нове: state.words.filter((w) => w.status === 'нове').length,
        'не знаю': state.words.filter((w) => w.status === 'не знаю').length,
        вчу: state.words.filter((w) => w.status === 'вчу').length,
        вивчила: state.words.filter((w) => w.status === 'вивчила' || w.status === 'знаю').length,
      },
      newWordsWeek,
      lessonsCompleted: state.completedLessonIds.length,
      accuracyByType: computeAccuracyByType(state.words),
      hardestWords: state.words
        .filter((w) => w.status === 'не знаю' || (w.recentErrorDatesJson?.length || 0) > 0)
        .slice(0, 6),
      debates: {
        totalMinutes: state.debates.reduce((s, d) => s + d.durationMinutes, 0),
        sessionsCount: state.debates.length,
        recent: state.debates.slice(0, 6),
      },
      selfDev: {
        entriesCount: state.selfDevEntries.length,
        recent: state.selfDevEntries.slice(0, 6),
      },
      screenwriting: {
        analysesCount: state.screenplayNotes.length,
      },
      tasksCompleted: state.tasks.filter((t) => t.completed).length,
      tasksOpen: state.tasks.filter((t) => !t.completed).length,
      gamification: buildGamificationSummary(state, today),
    } as T;
  }

  if (path === '/api/backup' && method === 'GET') {
    return state as T;
  }

  // Grammar rule completion
  if (path === '/api/grammar/complete' && method === 'POST') {
    const ruleId = String(body.ruleId || '').trim();
    const list = new Set(state.user.grammarCompletedIdsJson || []);
    const shouldComplete = typeof body.completed === 'boolean' ? body.completed : !list.has(ruleId);
    if (shouldComplete) {
      list.add(ruleId);
      const plan = ensureTodayPlan(state);
      plan.englishDone = true;
      awardEventReward(
        state,
        `grammar:${ruleId}`,
        today,
        'Завершено граматичне правило',
        20,
        12,
        'completion'
      );
      checkAndAwardPlanRewards(state, plan, today);
    } else {
      list.delete(ruleId);
    }
    state.user.grammarCompletedIdsJson = Array.from(list);
    saveState(state);
    return { grammarCompletedIdsJson: state.user.grammarCompletedIdsJson } as T;
  }

  // Proposals for new rules/blocks to build from feedback (no password gate)
  if (path === '/api/developer/proposals' && method === 'GET') {
    return (state.developerProposals || []) as T;
  }
  if (path === '/api/developer/proposals' && method === 'POST') {
    const title = String(body.title || '').trim();
    if (!title) throw new Error('Вкажіть назву пропозиції або блоку для створення');
    const existing = (state.developerProposals || []).find(
      (p) => p.title.trim().toLowerCase() === title.toLowerCase()
    );
    if (existing) {
      return existing as T;
    }
    const created: DeveloperProposalItem = {
      id: ++state.nextId,
      title,
      category: String(body.category || 'Граматика').trim(),
      details: body.details ? String(body.details).trim() : null,
      source: String(body.source || 'user'),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    state.developerProposals = [created, ...(state.developerProposals || [])];
    saveState(state);
    return created as T;
  }
  if (path.startsWith('/api/developer/proposals/') && method === 'PATCH') {
    const id = Number(path.split('/').pop());
    const idx = (state.developerProposals || []).findIndex((p) => p.id === id);
    if (idx === -1 || !state.developerProposals) throw new Error('Пропозицію не знайдено');
    state.developerProposals[idx] = {
      ...state.developerProposals[idx],
      ...(typeof body.title === 'string' && body.title.trim() ? { title: body.title.trim() } : {}),
      ...(typeof body.details === 'string' ? { details: body.details.trim() || null } : {}),
      ...(body.status === 'pending' || body.status === 'done' ? { status: body.status } : {}),
    };
    saveState(state);
    return state.developerProposals[idx] as T;
  }
  if (path.startsWith('/api/developer/proposals/') && method === 'DELETE') {
    const id = Number(path.split('/').pop());
    state.developerProposals = (state.developerProposals || []).filter((p) => p.id !== id);
    saveState(state);
    return { ok: true } as T;
  }

  throw new Error('Запит не підтримується.');
}

export function exportLocalBackupJson(): string {
  return JSON.stringify(loadState(), null, 2);
}

function applyLocalTutorFeedback(
  state: LocalStoreState,
  rawText: string,
  today: string,
  fileName?: string
) {
  const structured = extractStructuredTutorFeedback(rawText);

  const existingByKey = new Map<string, WordItem>();
  const existingByBaseKey = new Map<string, WordItem>();
  for (const w of state.words) {
    const k = normalizeWordLookupKey(w.en);
    if (k) existingByKey.set(k, w);
    const bk = canonicalWordKey(w.en);
    if (bk && !existingByBaseKey.has(bk)) existingByBaseKey.set(bk, w);
  }

  const foundCount = structured.wordsToLearn.length;
  let skippedPreviousCount = 0;
  let updatedTranslationsCount = 0;
  const added: TutorFeedbackItem['wordsToAddJson'] = [];

  for (const item of structured.wordsToLearn) {
    const key = normalizeWordLookupKey(item.en);
    const baseKey = canonicalWordKey(item.en);
    if (!key) continue;

    const resolvedUk = (item.uk || '').trim() || lookupLocalUkTranslation(item.en) || '';
    const exactDup = existingByKey.get(key);
    const baseDup = exactDup || (baseKey ? existingByBaseKey.get(baseKey) : undefined);

    if (baseDup) {
      // Enrich missing translation / example / topic without creating a duplicate word!
      if (isMissingUkTranslation(baseDup.uk) && resolvedUk) {
        baseDup.uk = resolvedUk;
        baseDup.needsReview = false;
        updatedTranslationsCount += 1;
      } else {
        skippedPreviousCount += 1;
      }
      if (item.exampleEn && (!baseDup.examplesJson || baseDup.examplesJson.length === 0)) {
        baseDup.examplesJson = [{ en: item.exampleEn, uk: resolvedUk || baseDup.uk }];
      }
      const topicName = extractTopicCategoryFromReason(item.reasonUk);
      if (topicName && !(baseDup.categories || []).some((c) => c.type === 'тема' && c.name === topicName)) {
        baseDup.categories = [...(baseDup.categories || []), { id: ++state.nextId, name: topicName, type: 'тема' }];
      }
      continue;
    }

    const whereLabel = fileName
      ? `${item.reasonUk || 'Файл'} (${fileName})`
      : item.reasonUk || `Фідбек репетитора (${today})`;

    const freqInfo = getFrequencyInfo(item.en);
    const newWord: WordItem = {
      id: ++state.nextId,
      en: item.en,
      uk: resolvedUk || 'уточнити переклад',
      whereFound: whereLabel.slice(0, 140),
      ipa: item.ipa || null,
      readingUk: '',
      audioUrl: null,
      partOfSpeech: item.en.includes(' ') ? 'фраза / вираз' : null,
      examplesJson: item.exampleEn ? [{ en: item.exampleEn, uk: resolvedUk }] : [],
      collocationsJson: [],
      antonymsJson: [],
      similarMistakesJson: item.reasonUk ? [item.reasonUk] : [],
      zipfScore: freqInfo.zipfScore,
      frequencyLabel: freqInfo.frequencyLabel,
      isNgsl: freqInfo.isNgsl,
      spokenUsage: freqInfo.spokenUsage,
      isAiEstimated: false,
      isIpaAiGenerated: false,
      needsReview: !resolvedUk,
      register: 'нейтральне',
      dataSource: 'tutor_feedback',
      status: 'нове',
      correctDaysJson: [],
      recentErrorDatesJson: [],
      attemptHistoryJson: [],
      sentenceSuccessCount: 0,
      createdAt: new Date().toISOString(),
      categories: inferDefaultCategoriesForWord(item.en, freqInfo.zipfScore, item.reasonUk),
      card: { due: new Date().toISOString(), scheduledDays: 0, reps: 0, lapses: 0, state: 0 },
    };

    state.words.unshift(newWord);
    clearDeletedWordTombstone(state, item.en);
    existingByKey.set(key, newWord);
    if (baseKey && !existingByBaseKey.has(baseKey)) existingByBaseKey.set(baseKey, newWord);

    added.push({
      en: item.en,
      uk: resolvedUk || 'уточнити переклад',
      ipa: '',
      readingUk: '',
      isPhrase: item.en.includes(' '),
      reasonUk: item.reasonUk,
      ...(item.exampleEn ? { exampleEn: item.exampleEn } : {}),
    });
  }

  // Deduplicate mistakes against existing state.mistakes
  const existingMistakeKeys = new Set(
    state.mistakes.map(
      (m) => `${m.userFragment.trim().toLowerCase()}|${m.correction.trim().toLowerCase()}`
    )
  );
  let newMistakesCount = 0;
  for (const rule of structured.rules) {
    if (!rule.wrongEn || rule.wrongEn === '—') continue;
    const mk = `${rule.wrongEn.trim().toLowerCase()}|${rule.betterEn.trim().toLowerCase()}`;
    if (existingMistakeKeys.has(mk)) continue;
    existingMistakeKeys.add(mk);
    newMistakesCount += 1;
    state.mistakes.unshift({
      id: ++state.nextId,
      originalText: `Фідбек репетитора (${today}) · ${rule.titleUk}`.slice(0, 220),
      userFragment: rule.wrongEn,
      correction: rule.betterEn,
      explanationUk: rule.ruleUk,
      ruleUk: rule.drillEn ? `Drill: ${rule.drillEn}` : rule.titleUk,
      resolved: false,
      createdAt: new Date().toISOString(),
    });
  }

  // Deduplicate developer proposals ("що ще створити")
  const proposedList = extractDeveloperProposalTitlesFromFeedback({
    nextLessonTopicUk:
      structured.titleHintUk ||
      structured.grammarFocus.slice(0, 2).join(' · ') ||
      'Закріплення нових слів і правил репетитора',
    grammarFocus: structured.grammarFocus,
    rules: structured.rules,
  });
  const currentProps = state.developerProposals || [];
  const existingPropKeys = new Set(currentProps.map((p) => p.title.trim().toLowerCase()));
  let newProposalsCount = 0;
  for (const item of proposedList) {
    const k = item.title.trim().toLowerCase();
    if (!k || existingPropKeys.has(k)) continue;
    existingPropKeys.add(k);
    newProposalsCount += 1;
    currentProps.unshift({
      id: ++state.nextId,
      title: item.title,
      category: item.category,
      details: item.details,
      source: 'tutor_feedback',
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  }
  state.developerProposals = currentProps;

  const processedCount = added.length;
  const normalizedRaw = rawText.trim();
  const alreadyHasExactFeedback = (state.tutorFeedbacks || []).some(
    (f) => f.rawText.trim() === normalizedRaw
  );
  const allDuplicates =
    alreadyHasExactFeedback ||
    (processedCount === 0 &&
      updatedTranslationsCount === 0 &&
      newMistakesCount === 0 &&
      newProposalsCount === 0 &&
      (foundCount > 0 || structured.rules.length > 0));

  if (allDuplicates) {
    return {
      feedback: (state.tutorFeedbacks || [])[0] || null,
      addedWords: [],
      repeatedWords: [],
      rules: structured.rules,
      foundCount,
      processedCount: 0,
      skippedPreviousCount,
      newProposalsCount: 0,
      allDuplicates: true,
    };
  }

  const fb: TutorFeedbackItem = {
    id: ++state.nextId,
    date: today,
    source: 'web',
    rawText: normalizedRaw.slice(0, 14000),
    summaryUk: structured.isWordBank
      ? `Опрацьовано файл словника${fileName ? ` «${fileName}»` : ''}: знайдено ${foundCount} слів/виразів, додано ${processedCount} нових (повторів пропущено: ${skippedPreviousCount}).`
      : `Проаналізовано фідбек${fileName ? ` «${fileName}»` : ''}: знайдено ${foundCount} слів/виразів, додано ${processedCount} (пропущено повторних: ${skippedPreviousCount}) та сформовано ${structured.rules.length} правил для повторення.`,
    nextLessonTopicUk:
      structured.titleHintUk ||
      structured.grammarFocus.slice(0, 2).join(' · ') ||
      'Закріплення нових слів і правил зауважень репетитора',
    grammarFocusJson:
      structured.grammarFocus.length > 0
        ? structured.grammarFocus
        : structured.isWordBank
          ? ['Розмовні фрази та вирази для природної мови']
          : ['Дієслово-зв’язка am / is / are', 'Збереження Past Simple у розповіді'],
    recommendationsJson:
      structured.recommendations.length > 0
        ? structured.recommendations
        : structured.isWordBank
          ? ['Повторити нові розмовні фрази у флеш-картках та іграх']
          : ['Відпрацювати всі слова з нового фідбеку у 5 вправах', 'Проговорити дрили вголос'],
    rulesJson: structured.rules,
    wordsToRepeatJson: [],
    wordsToAddJson: added.slice(0, 120),
    foundCount,
    processedCount,
    skippedPreviousCount,
    createdAt: new Date().toISOString(),
  };
  state.tutorFeedbacks = [fb, ...(state.tutorFeedbacks || [])];

  return {
    feedback: fb,
    addedWords: added,
    repeatedWords: [],
    rules: structured.rules,
    foundCount,
    processedCount,
    skippedPreviousCount,
    newProposalsCount,
    allDuplicates: false,
  };
}

export function importLocalBackupJson(jsonText: string) {
  const parsed = JSON.parse(jsonText) as Partial<LocalStoreState>;
  const current = loadState();
  const merged: LocalStoreState = {
    ...current,
    ...parsed,
    user: parsed.user || current.user,
  };
  saveState(merged);
}
