import React, { useEffect, useMemo, useState } from 'react';
import { apiFetch, speakEnglishWord } from '../lib/api.ts';
import { APP_CONFIG } from '../config/appConfig.ts';
import { WEEKLY_B2_C1_LESSONS } from '../data/curriculumData.ts';
import { DETAILED_GRAMMAR_RULES } from '../data/grammarData.ts';
import {
  buildWeeklyPlanFromFeedback,
  BUILTIN_LATEST_MD_FEEDBACK_URL,
} from '../lib/weeklyFeedbackGenerator.ts';
import {
  buildAntonymOptionsForWord,
  buildClozeQuestion,
  buildCollocationQuestion,
  buildCommonMistakeQuestions,
  buildErrorSpottingQuestions,
  buildSynonymOptionsForWord,
  checkTypedWordMatch,
  extractWordTopicFilters,
  getAllAntonymsForWord,
  getAllSynonymsForWord,
  getWordAttemptStats,
  getWordErrorPriorityScore,
  getWordPracticeCategories,
  getWordPracticeCount,
  sortWordsByFrequency,
  sortWordsByPriority,
  type CommonMistakeCategory,
  type PracticeCategoryFilter,
  type PracticePoolFilter,
} from '../lib/wordPracticeHelpers.ts';
import type {
  DailyEnglishPack,
  DashboardResponse,
  DeveloperProposalItem,
  LessonItem,
  PhraseDrillItem,
  QuestionDrillItem,
  SingleTranslationCheckResult,
  TutorFeedbackItem,
  WordItem,
} from '../types/app.ts';
import { QuickNoteModal, QuickTaskModal } from './QuickAddModals.tsx';
import { GrammarPracticeTab } from './GrammarPracticeTab.tsx';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Brain,
  CheckCircle2,
  Edit3,
  FileText,
  FileUp,
  HelpCircle,
  Layers,
  MessageSquareQuote,
  Plus,
  RefreshCw,
  RotateCw,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';

interface EnglishWorkspaceProps {
  dashboard: DashboardResponse;
  initialLessonId?: number | null;
  initialTab?: EnglishTab;
  onBack: () => void;
  onRefresh: () => void;
}

export type EnglishTab =
  | 'daily'
  | 'grammar'
  | 'words_practice'
  | 'translation'
  | 'phrases'
  | 'weekly'
  | 'tutor_feedback'
  | 'mistakes';

type WordExerciseMode =
  | 'flipcards'
  | 'match_pairs'
  | 'fill_blank'
  | 'synonyms'
  | 'antonyms'
  | 'collocations_build'
  | 'spelling_audio'
  | 'error_spot'
  | 'common_mistakes_drill';

interface SessionAttemptEntry {
  id: string;
  wordId: number;
  en: string;
  uk: string;
  exerciseType: string;
  ok: boolean;
  userAnswer: string;
  expectedAnswer: string;
  timestamp: number;
}

interface DueCard {
  word: WordItem;
  card: {
    due: string;
    scheduledDays: number;
    reps: number;
    lapses: number;
  };
}

interface SentenceCheckItem {
  status: 'green' | 'blue' | 'yellow' | 'red';
  original: string;
  correction: string;
  explanation_uk: string;
  rule: string;
  alternatives: string[];
}

interface MistakeItem {
  id: number;
  originalText: string;
  userFragment: string;
  correction: string;
  explanationUk: string;
  ruleUk: string;
  resolved: boolean;
  createdAt: string;
}

// Read-only C1 practice preview ONLY when the user has not yet added personal words (never saved to DB)
const READONLY_PRACTICE_SAMPLE: WordItem[] = [
  {
    id: -1,
    en: 'eloquent',
    uk: 'красномовний, виразний',
    whereFound: 'Демо-приклад (не збережено у словник)',
    ipa: '/ˈeləkwənt/',
    audioUrl: null,
    partOfSpeech: 'прикметник',
    examplesJson: [
      {
        en: 'Her eloquent rebuttal shifted the mood of the entire debate.',
        uk: 'Її красномовне спростування змінило настрій усієї дискусії.',
      },
    ],
    collocationsJson: ['eloquent speech', 'eloquent silence'],
    antonymsJson: ['inarticulate', 'tongue-tied', 'halting'],
    similarMistakesJson: [],
    zipfScore: 4.1,
    frequencyLabel: 'Інколи',
    isNgsl: false,
    spokenUsage: 'інколи',
    isAiEstimated: false,
    isIpaAiGenerated: false,
    needsReview: false,
    register: 'офіційне',
    dataSource: 'manual',
    status: 'вчу',
    correctDaysJson: [],
    sentenceSuccessCount: 0,
    createdAt: '',
    synonyms: [
      { synonymEn: 'articulate', translationUk: 'чіткий, виразний', frequencyLabel: 'Інколи', nuanceUk: 'чітка логіка мови' },
    ],
  },
  {
    id: -2,
    en: 'ambiguous',
    uk: 'неоднозначний, двозначний',
    whereFound: 'Демо-приклад (не збережено у словник)',
    ipa: '/æmˈbɪɡjuəs/',
    audioUrl: null,
    partOfSpeech: 'прикметник',
    examplesJson: [
      {
        en: 'The ending remains deliberately ambiguous so the viewer draws their own conclusion.',
        uk: 'Фінал залишається навмисно неоднозначним, щоб глядач зробив власний висновок.',
      },
    ],
    collocationsJson: ['remain ambiguous', 'ambiguous remark'],
    antonymsJson: ['unambiguous', 'explicit', 'clear-cut'],
    similarMistakesJson: [],
    zipfScore: 4.2,
    frequencyLabel: 'Інколи',
    isNgsl: false,
    spokenUsage: 'інколи',
    isAiEstimated: false,
    isIpaAiGenerated: false,
    needsReview: false,
    register: 'нейтральне',
    dataSource: 'manual',
    status: 'вчу',
    correctDaysJson: [],
    sentenceSuccessCount: 0,
    createdAt: '',
    synonyms: [
      { synonymEn: 'equivocal', translationUk: 'ухильний, двозначний', frequencyLabel: 'Рідко', nuanceUk: 'книжний відтінок' },
    ],
  },
  {
    id: -3,
    en: 'resilient',
    uk: 'стійкий, здатний швидко відновлюватися',
    whereFound: 'Демо-приклад (не збережено у словник)',
    ipa: '/rɪˈzɪliənt/',
    audioUrl: null,
    partOfSpeech: 'прикметник',
    examplesJson: [
      {
        en: 'Consistent small habits build a far more resilient routine than bursts of intensity.',
        uk: 'Послідовні невеликі звички формують значно стійкіший ритм, ніж спалахи інтенсивності.',
      },
    ],
    collocationsJson: ['resilient mindset', 'remarkably resilient'],
    antonymsJson: ['fragile', 'vulnerable', 'brittle'],
    similarMistakesJson: [],
    zipfScore: 4.3,
    frequencyLabel: 'Інколи',
    isNgsl: false,
    spokenUsage: 'щодня',
    isAiEstimated: false,
    isIpaAiGenerated: false,
    needsReview: false,
    register: 'нейтральне',
    dataSource: 'manual',
    status: 'вчу',
    correctDaysJson: [],
    sentenceSuccessCount: 0,
    createdAt: '',
    synonyms: [
      { synonymEn: 'hardy', translationUk: 'витривалий', frequencyLabel: 'Інколи', nuanceUk: 'фізична або психологічна витривалість' },
    ],
  },
  {
    id: -4,
    en: 'meticulous',
    uk: 'прискіпливий до деталей, скрупульозний',
    whereFound: 'Демо-приклад (не збережено у словник)',
    ipa: '/məˈtɪkjələs/',
    audioUrl: null,
    partOfSpeech: 'прикметник',
    examplesJson: [
      {
        en: 'The profile praises her meticulous attention to fabric and silhouette.',
        uk: 'Профіль відзначає її скрупульозну увагу до тканини й силуету.',
      },
    ],
    collocationsJson: ['meticulous research', 'meticulous planning'],
    antonymsJson: ['careless', 'sloppy', 'negligent'],
    similarMistakesJson: [],
    zipfScore: 3.9,
    frequencyLabel: 'Інколи',
    isNgsl: false,
    spokenUsage: 'інколи',
    isAiEstimated: false,
    isIpaAiGenerated: false,
    needsReview: false,
    register: 'нейтральне',
    dataSource: 'manual',
    status: 'вчу',
    correctDaysJson: [],
    sentenceSuccessCount: 0,
    createdAt: '',
    synonyms: [
      { synonymEn: 'scrupulous', translationUk: 'сумлінний, ретельний', frequencyLabel: 'Рідко', nuanceUk: 'високий стандарт точності' },
    ],
  },
];

const POOL_FILTERS: Array<{ id: PracticePoolFilter; label: string }> = [
  { id: 'all', label: 'Усі слова' },
  { id: 'errors_priority', label: 'Погано знаю / Помилки (пріоритет)' },
  { id: 'most_frequent', label: 'Найчастіші в щоденній мові' },
  { id: 'least_frequent', label: 'Найрідкісніші' },
  { id: 'recently_added', label: 'Недавно додані' },
  { id: 'new_words', label: 'Лише нові' },
  { id: 'review_words', label: 'Повторення' },
];

const CATEGORY_FILTERS: Array<{ id: PracticeCategoryFilter; label: string }> = [
  { id: 'all', label: 'Усі категорії' },
  { id: 'phrases', label: 'Фрази й вирази' },
  { id: 'phrasal_verbs', label: 'Фразові дієслова' },
  { id: 'verbs', label: 'Дієслова' },
  { id: 'nouns', label: 'Іменники' },
  { id: 'adjectives', label: 'Прикметники' },
  { id: 'frequent', label: 'Часто вживані' },
];

const MATCH_PAGE_SIZE = 10;

export const EnglishWorkspace: React.FC<EnglishWorkspaceProps> = ({
  dashboard,
  initialLessonId,
  initialTab = 'daily',
  onBack,
  onRefresh,
}) => {
  const [tab, setTab] = useState<EnglishTab>(initialTab);
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [manualAddMsg, setManualAddMsg] = useState<string | null>(null);

  // Daily Pack (New words + Review words + Phrases + Tutor Feedbacks)
  const [dailyPack, setDailyPack] = useState<DailyEnglishPack | null>(null);
  const [userWords, setUserWords] = useState<WordItem[]>([]);
  const [dueCards, setDueCards] = useState<DueCard[]>([]);
  const [lessonsList, setLessonsList] = useState<LessonItem[]>([]);
  const [mistakesList, setMistakesList] = useState<MistakeItem[]>([]);

  // Inline Quick Edit / Delete for Words in "Слова дня"
  const [quickEditWord, setQuickEditWord] = useState<WordItem | null>(null);
  const [qEn, setQEn] = useState('');
  const [qUk, setQUk] = useState('');
  const [qIpa, setQIpa] = useState('');
  const [qPos, setQPos] = useState('');
  const [qStatus, setQStatus] = useState('нове');
  const [qSaving, setQSaving] = useState(false);

  // Word Exercises (9 organized modes + Pool filter + Category/Topic filter + Swipe Cards + Repetition Feedback)
  const [poolFilter, setPoolFilter] = useState<PracticePoolFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<PracticeCategoryFilter>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [practiceCount, setPracticeCount] = useState<number>(10); // 0 = All matching
  const [exMode, setExMode] = useState<WordExerciseMode>('flipcards');
  const [useDemoSample, setUseDemoSample] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [swipeState, setSwipeState] = useState<{
    active: boolean;
    startX: number;
    startY: number;
    dx: number;
    dy: number;
    exiting: 'left' | 'right' | null;
  }>({ active: false, startX: 0, startY: 0, dx: 0, dy: 0, exiting: null });
  const [exIdx, setExIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [exResult, setExResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [matchRound, setMatchRound] = useState(0);
  const [matchSelectedEn, setMatchSelectedEn] = useState<number | null>(null);
  const [matchedIds, setMatchedIds] = useState<number[]>([]);
  const [matchErrorId, setMatchErrorId] = useState<number | null>(null);

  // Typed exercises, dictation translation toggle & Common mistakes drill state
  const [typedAnswer, setTypedAnswer] = useState('');
  const [showSpellingHint, setShowSpellingHint] = useState(false);
  const [showDictationTranslation, setShowDictationTranslation] = useState(false);
  const [mistakeCatFilter, setMistakeCatFilter] = useState<CommonMistakeCategory>('Усі');
  const [mistakeSavedNotice, setMistakeSavedNotice] = useState<string | null>(null);

  // Repetition Feedback (Правильно vs Помилки during training)
  const [sessionResults, setSessionResults] = useState<SessionAttemptEntry[]>([]);
  const [showSessionBreakdown, setShowSessionBreakdown] = useState(false);
  const [onlyMistakesWordIds, setOnlyMistakesWordIds] = useState<number[] | null>(null);
  const [expandingCardId, setExpandingCardId] = useState<number | null>(null);

  // Translation: Passage UK->EN & Questions UK->EN
  const [transDirection, setTransDirection] = useState<'uk_to_en' | 'en_to_uk'>('uk_to_en');
  const [transTopic, setTransTopic] = useState('мікс часів, дебати та правила з фідбеку');
  const [sourceText, setSourceText] = useState('');
  const [passageMeta, setPassageMeta] = useState<{
    usedWords: string[];
    idealEn?: string;
    notesUk?: string;
  } | null>(null);
  const [showPassageIdeal, setShowPassageIdeal] = useState(false);
  const [userTranslation, setUserTranslation] = useState('');
  const [passageGenerating, setPassageGenerating] = useState(false);
  const [transChecking, setTransChecking] = useState(false);
  const [transResult, setTransResult] = useState<{
    overallSummaryUk: string;
    sentences: SentenceCheckItem[];
  } | null>(null);
  const [disagreeOpenIdx, setDisagreeOpenIdx] = useState<number | null>(null);
  const [disagreeReason, setDisagreeReason] = useState('');

  // Question Drills
  const [questionItems, setQuestionItems] = useState<QuestionDrillItem[]>([]);
  const [questionLoading, setQuestionLoading] = useState(false);
  const [questionAnswers, setQuestionAnswers] = useState<Record<string, string>>({});
  const [questionCheckingId, setQuestionCheckingId] = useState<string | null>(null);
  const [questionResults, setQuestionResults] = useState<Record<string, SingleTranslationCheckResult>>({});

  // Phrase Drills
  const [phraseItems, setPhraseItems] = useState<PhraseDrillItem[]>([]);
  const [phraseLoading, setPhraseLoading] = useState(false);
  const [phraseAnswers, setPhraseAnswers] = useState<Record<string, string>>({});
  const [phraseCheckingId, setPhraseCheckingId] = useState<string | null>(null);
  const [phraseResults, setPhraseResults] = useState<Record<string, SingleTranslationCheckResult>>({});

  // Weekly B2 -> C1 Topics
  const [selectedWeekOrder, setSelectedWeekOrder] = useState<number>(
    initialLessonId || dashboard.currentLesson?.orderNum || 1
  );
  const [drillAnswers, setDrillAnswers] = useState<Record<string, string>>({});
  const [completingWeek, setCompletingWeek] = useState(false);
  const [weekFeedback, setWeekFeedback] = useState<string | null>(null);
  const [weeklyMcqPicked, setWeeklyMcqPicked] = useState<Record<string, string>>({});
  const [weeklyFixInputs, setWeeklyFixInputs] = useState<Record<string, string>>({});
  const [weeklyFixChecked, setWeeklyFixChecked] = useState<Record<string, { ok: boolean; expected: string }>>({});
  const [importingBuiltinMd, setImportingBuiltinMd] = useState(false);

  // Tutor Feedback Analyzer
  const [tutorInput, setTutorInput] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [tutorAnalyzing, setTutorAnalyzing] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [tutorSubmitNotice, setTutorSubmitNotice] = useState<string | null>(null);
  const [tutorHistory, setTutorHistory] = useState<TutorFeedbackItem[]>([]);
  const [proposalsList, setProposalsList] = useState<DeveloperProposalItem[]>([]);

  const loadWorkspaceData = async () => {
    try {
      const [pack, l, w, due, m, tf, props] = await Promise.all([
        apiFetch<DailyEnglishPack>('/api/english/daily-pack').catch(() => null),
        apiFetch<LessonItem[]>('/api/lessons'),
        apiFetch<WordItem[]>('/api/words'),
        apiFetch<DueCard[]>('/api/cards/due'),
        apiFetch<MistakeItem[]>('/api/mistakes').catch(() => []),
        apiFetch<TutorFeedbackItem[]>('/api/tutor-feedback').catch(() => []),
        apiFetch<DeveloperProposalItem[]>('/api/developer/proposals').catch(() => []),
      ]);
      if (pack) setDailyPack(pack);
      setLessonsList(l);
      setUserWords(w);
      setDueCards(due);
      setMistakesList(m);
      setTutorHistory(tf);
      setProposalsList(props);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    void loadWorkspaceData();
  }, []);

  const newWordsList = dailyPack?.newWords || userWords.filter((w) => w.status === 'нове');
  const reviewWordsList = dailyPack?.reviewWords || userWords.filter((w) => w.status !== 'нове');

  useEffect(() => {
    if (tab === 'translation' && questionItems.length === 0 && !questionLoading) {
      void handleGenerateQuestions();
    }
    if (tab === 'phrases' && phraseItems.length === 0 && !phraseLoading) {
      void handleGeneratePhrases();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const weeklyMeta =
    WEEKLY_B2_C1_LESSONS.find((w) => w.orderNum === selectedWeekOrder) || WEEKLY_B2_C1_LESSONS[0];
  const dbLesson = lessonsList.find((l) => l.orderNum === selectedWeekOrder);

  const openQuickEdit = (w: WordItem) => {
    setQuickEditWord(w);
    setQEn(w.en);
    setQUk(w.uk);
    setQIpa(w.ipa || '');
    setQPos(w.partOfSpeech || '');
    setQStatus(w.status || 'нове');
  };

  const handleSaveQuickEdit = async () => {
    if (!quickEditWord || !qEn.trim() || !qUk.trim()) return;
    setQSaving(true);
    try {
      await apiFetch(`/api/words/${quickEditWord.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          en: qEn.trim(),
          uk: qUk.trim(),
          ipa: qIpa.trim(),
          partOfSpeech: qPos.trim(),
          status: qStatus,
        }),
      });
      setQuickEditWord(null);
      await loadWorkspaceData();
      onRefresh();
    } finally {
      setQSaving(false);
    }
  };

  const handleDeleteWordInline = async (wordId: number) => {
    await apiFetch(`/api/words/${wordId}`, { method: 'DELETE' });
    await loadWorkspaceData();
    onRefresh();
  };

  const handleExpandFlashcard = async (wordId: number) => {
    if (wordId <= 0) return;
    setExpandingCardId(wordId);
    try {
      const res = await apiFetch<{ word: WordItem }>(`/api/words/${wordId}/expand`, {
        method: 'POST',
      });
      if (res.word) {
        setUserWords((prev) => prev.map((w) => (w.id === wordId ? res.word : w)));
        await loadWorkspaceData();
        onRefresh();
      }
    } catch {
      // ignore offline expansion failures
    } finally {
      setExpandingCardId(null);
    }
  };

  const handleManualAddWord = async (vocab: {
    en: string;
    uk: string;
    ipa?: string;
    partOfSpeech?: string;
    sourceLabel: string;
  }) => {
    setManualAddMsg(null);
    try {
      let enriched: Record<string, unknown> = {};
      try {
        const prev = await apiFetch<{ preview: Record<string, unknown> }>('/api/words/preview', {
          method: 'POST',
          body: JSON.stringify({ en: vocab.en, uk: vocab.uk }),
        });
        enriched = prev.preview || {};
      } catch {
        // proceed with manual fields
      }
      await apiFetch('/api/words', {
        method: 'POST',
        body: JSON.stringify({
          en: vocab.en,
          uk: vocab.uk,
          whereFound: vocab.sourceLabel,
          ipa: vocab.ipa || enriched.ipa || '',
          partOfSpeech: vocab.partOfSpeech || enriched.partOfSpeech || '',
          ...enriched,
          categories: (enriched.suggestedCategories as unknown[]) || [{ name: 'Словник', type: 'контекст' }],
        }),
      });
      setManualAddMsg(`Додано до твого словника: «${vocab.en}» — ${vocab.uk}`);
      await loadWorkspaceData();
      onRefresh();
    } catch (err: unknown) {
      setManualAddMsg(err instanceof Error ? err.message : 'Слово вже у словнику або помилка');
    }
  };

  const handleCompleteWeek = async () => {
    setCompletingWeek(true);
    setWeekFeedback(null);
    try {
      const idToComplete = dbLesson?.id || weeklyMeta.orderNum;
      await apiFetch(`/api/lessons/${idToComplete}/complete`, {
        method: 'POST',
        body: JSON.stringify({ accuracy: 92 }),
      });
      setWeekFeedback('Тему тижня зараховано! День з англійської відмічено як виконаний.');
      await loadWorkspaceData();
      onRefresh();
    } catch (err: unknown) {
      setWeekFeedback(err instanceof Error ? err.message : 'Помилка збереження');
    } finally {
      setCompletingWeek(false);
    }
  };

  const resetPracticeProgress = () => {
    setCardIndex(0);
    setExIdx(0);
    setSelectedOption(null);
    setExResult(null);
    setTypedAnswer('');
    setShowSpellingHint(false);
    setShowDictationTranslation(false);
    setMistakeSavedNotice(null);
    setMatchedIds([]);
    setMatchSelectedEn(null);
    setMatchRound(0);
    setIsFlipped(false);
    setSwipeState({ active: false, startX: 0, startY: 0, dx: 0, dy: 0, exiting: null });
  };

  const logSessionEntry = (entry: Omit<SessionAttemptEntry, 'id' | 'timestamp'>) => {
    setSessionResults((prev) => [
      {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
      },
      ...prev.slice(0, 59),
    ]);
  };

  const availableTopicFilters = useMemo(
    () => extractWordTopicFilters(userWords),
    [userWords]
  );

  // Step 1 of filtering: pool filter (strict — NEVER silently falls back to unrelated words!)
  const baseAfterPoolFilter = useMemo(() => {
    if (useDemoSample && userWords.length === 0) return READONLY_PRACTICE_SAMPLE;

    let base = [...userWords];

    if (onlyMistakesWordIds && onlyMistakesWordIds.length > 0) {
      const idSet = new Set(onlyMistakesWordIds);
      base = base.filter((w) => idSet.has(w.id));
    }

    if (poolFilter === 'errors_priority') {
      const onlyErrors = base.filter(
        (w) =>
          w.status === 'не знаю' ||
          Boolean(w.needsReview) ||
          (w.recentErrorDatesJson?.length ?? 0) > 0 ||
          (w.card?.lapses ?? 0) > 0
      );
      base = sortWordsByPriority(onlyErrors);
    } else if (poolFilter === 'most_frequent') {
      base = sortWordsByFrequency(base, 'desc');
    } else if (poolFilter === 'least_frequent') {
      base = sortWordsByFrequency(base, 'asc');
    } else if (poolFilter === 'recently_added') {
      base = [...base].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else if (poolFilter === 'new_words') {
      base = sortWordsByPriority(base.filter((w) => w.status === 'нове'));
    } else if (poolFilter === 'review_words') {
      const reviewWords = base.filter(
        (w) =>
          w.status !== 'нове' ||
          (w.card?.reps ?? 0) > 0 ||
          (w.attemptHistoryJson?.length ?? 0) > 0 ||
          Boolean(w.needsReview)
      );
      base = sortWordsByPriority(reviewWords);
    } else {
      base = sortWordsByPriority(base);
    }

    return base;
  }, [userWords, poolFilter, useDemoSample, onlyMistakesWordIds]);

  // Step 2 of filtering: POS / category + dictionary topic tag
  const filteredSortedPool = useMemo(() => {
    let base = baseAfterPoolFilter;
    if (categoryFilter !== 'all') {
      base = base.filter((w) => getWordPracticeCategories(w).includes(categoryFilter));
    }
    if (topicFilter !== 'all') {
      const tLower = topicFilter.toLowerCase();
      base = base.filter((w) =>
        (w.categories || []).some((c) => c.name.trim().toLowerCase() === tLower)
      );
    }
    return base;
  }, [baseAfterPoolFilter, categoryFilter, topicFilter]);

  const practiceWords = useMemo(() => {
    if (practiceCount <= 0 || practiceCount >= filteredSortedPool.length) {
      return filteredSortedPool;
    }
    return filteredSortedPool.slice(0, practiceCount);
  }, [filteredSortedPool, practiceCount]);

  const flipDeck = useMemo(() => {
    const dueIds = new Set(dueCards.map((d) => d.word.id));
    return practiceWords.map((w) => {
      const dueMatch = dueIds.has(w.id) ? dueCards.find((d) => d.word.id === w.id)?.card : null;
      return {
        word: w,
        card: {
          due: dueMatch?.due || w.card?.due || '',
          scheduledDays: dueMatch?.scheduledDays || w.card?.scheduledDays || 0,
          reps: dueMatch?.reps || w.card?.reps || 0,
          lapses: dueMatch?.lapses || w.card?.lapses || 0,
        },
      };
    });
  }, [practiceWords, dueCards]);

  const currentFlipCard = flipDeck[cardIndex % Math.max(1, flipDeck.length)] || null;
  const currentDrillWord = practiceWords[exIdx % Math.max(1, practiceWords.length)] || null;

  const handleFlipRate = async (rating: 1 | 2 | 3 | 4) => {
    if (!currentFlipCard) return;
    const isCorrect = rating >= 2;
    const ratingLabels: Record<1 | 2 | 3 | 4, string> = {
      1: 'Не знаю (свайп ✗)',
      2: 'Важко',
      3: 'Знаю (свайп ✓)',
      4: 'Легко',
    };
    logSessionEntry({
      wordId: currentFlipCard.word.id,
      en: currentFlipCard.word.en,
      uk: currentFlipCard.word.uk,
      exerciseType: 'Картка (свайп)',
      ok: isCorrect,
      userAnswer: ratingLabels[rating],
      expectedAnswer: currentFlipCard.word.uk,
    });
    if (currentFlipCard.word.id > 0) {
      await apiFetch(`/api/cards/${currentFlipCard.word.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ rating }),
      });
      onRefresh();
    }
    setIsFlipped(false);
    if (cardIndex + 1 < flipDeck.length) {
      setCardIndex(cardIndex + 1);
    } else {
      setCardIndex(0);
      if (currentFlipCard.word.id > 0) await loadWorkspaceData();
    }
  };

  const triggerSwipeCommit = (direction: 'left' | 'right') => {
    if (!currentFlipCard || swipeState.exiting) return;
    setSwipeState((prev) => ({
      ...prev,
      active: false,
      dx: direction === 'left' ? -360 : 360,
      dy: 12,
      exiting: direction,
    }));
    window.setTimeout(() => {
      setSwipeState({ active: false, startX: 0, startY: 0, dx: 0, dy: 0, exiting: null });
      void handleFlipRate(direction === 'left' ? 1 : 3);
    }, 180);
  };

  useEffect(() => {
    if (tab !== 'words_practice' || exMode !== 'flipcards' || !currentFlipCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerSwipeCommit('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerSwipeCommit('right');
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsFlipped((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, exMode, currentFlipCard, swipeState.exiting]);

  // Exercise 3: C1 Cloze Context Test (NO upfront Ukrainian hint!)
  const blankQuestion = useMemo(() => {
    if (!currentDrillWord) return null;
    return buildClozeQuestion(
      currentDrillWord,
      userWords.length > 0 ? userWords : practiceWords
    );
  }, [currentDrillWord, userWords, practiceWords]);

  // Exercise 4: Real Synonyms ONLY (filtered to words that have real thesaurus/dictionary synonyms)
  const synonymDeck = useMemo(() => {
    const refPool = userWords.length > 0 ? userWords : practiceWords;
    return practiceWords
      .map((w) => {
        const q = buildSynonymOptionsForWord(w, refPool);
        return q ? { word: w, q } : null;
      })
      .filter((x): x is { word: WordItem; q: NonNullable<ReturnType<typeof buildSynonymOptionsForWord>> } => Boolean(x));
  }, [practiceWords, userWords]);
  const currentSynonymEntry = synonymDeck[exIdx % Math.max(1, synonymDeck.length)] || null;

  // Exercise 5: Real Antonyms ONLY (filtered to words that have real thesaurus/dictionary antonyms)
  const antonymDeck = useMemo(() => {
    const refPool = userWords.length > 0 ? userWords : practiceWords;
    return practiceWords
      .map((w) => {
        const q = buildAntonymOptionsForWord(w, refPool);
        return q ? { word: w, q } : null;
      })
      .filter((x): x is { word: WordItem; q: NonNullable<ReturnType<typeof buildAntonymOptionsForWord>> } => Boolean(x));
  }, [practiceWords, userWords]);
  const currentAntonymEntry = antonymDeck[exIdx % Math.max(1, antonymDeck.length)] || null;

  // Exercise 6: Collocations & Prepositional Precision C1 (NO upfront Ukrainian!)
  const collocationQuestion = useMemo(() => {
    if (!currentDrillWord) return null;
    return buildCollocationQuestion(
      currentDrillWord,
      userWords.length > 0 ? userWords : practiceWords
    );
  }, [currentDrillWord, userWords, practiceWords]);

  // Exercise 2: Match Pairs (matched pairs disappear from both columns!)
  const totalMatchRounds = Math.max(1, Math.ceil(practiceWords.length / MATCH_PAGE_SIZE));
  const safeMatchRound = matchRound % totalMatchRounds;
  const matchBatch = useMemo(() => {
    const start = safeMatchRound * MATCH_PAGE_SIZE;
    return practiceWords.slice(start, start + MATCH_PAGE_SIZE);
  }, [practiceWords, safeMatchRound]);

  const shuffledUkBatch = useMemo(
    () => [...matchBatch].sort((a, b) => a.uk.localeCompare(b.uk)),
    [matchBatch]
  );

  const remainingEnMatch = useMemo(
    () => matchBatch.filter((w) => !matchedIds.includes(w.id)),
    [matchBatch, matchedIds]
  );
  const remainingUkMatch = useMemo(
    () => shuffledUkBatch.filter((w) => !matchedIds.includes(w.id)),
    [shuffledUkBatch, matchedIds]
  );

  // Exercise 8: Error Spotting & Natural C1 Correction (NO upfront spoilers!)
  const latestFeedback = dailyPack?.latestTutorFeedback || tutorHistory[0] || null;
  const errorSpotQuestions = useMemo(
    () => buildErrorSpottingQuestions(latestFeedback, mistakesList, userWords),
    [latestFeedback, mistakesList, userWords]
  );
  const currentErrorSpotQ = errorSpotQuestions[exIdx % Math.max(1, errorSpotQuestions.length)] || null;

  // Exercise 9: Common Mistakes & High-Frequency Traps (36+, zero spoilers upfront!)
  const allCommonMistakes = useMemo(
    () => buildCommonMistakeQuestions(latestFeedback, mistakesList, userWords),
    [latestFeedback, mistakesList, userWords]
  );
  const filteredCommonMistakes = useMemo(() => {
    if (mistakeCatFilter === 'Усі') return allCommonMistakes;
    return allCommonMistakes.filter((q) => q.category === mistakeCatFilter);
  }, [allCommonMistakes, mistakeCatFilter]);
  const currentCommonMistakeQ =
    filteredCommonMistakes[exIdx % Math.max(1, filteredCommonMistakes.length)] || null;

  const handleOptionAnswer = async (
    picked: string,
    correct: string,
    type: 'fill_blank' | 'synonym' | 'antonym' | 'collocations_build' | 'error_spot' | 'common_mistakes_drill',
    targetWordId?: number,
    customExplanation?: string,
    wordLabel?: { en: string; uk: string }
  ) => {
    if (exResult) return;
    const wordIdToLog = targetWordId ?? currentDrillWord?.id ?? 0;
    setSelectedOption(picked);
    const ok = picked.trim().toLowerCase() === correct.trim().toLowerCase();
    const exerciseLabels: Record<typeof type, string> = {
      fill_blank: 'Контекстний тест',
      synonym: 'Синонім',
      antonym: 'Антонім',
      collocations_build: 'Колокації й прийменники',
      error_spot: 'Знайди й виправ помилку',
      common_mistakes_drill: 'Типові пастки',
    };
    logSessionEntry({
      wordId: wordIdToLog,
      en: wordLabel?.en || currentDrillWord?.en || correct,
      uk: wordLabel?.uk || currentDrillWord?.uk || '',
      exerciseType: exerciseLabels[type],
      ok,
      userAnswer: picked,
      expectedAnswer: correct,
    });
    setExResult({
      ok,
      msg: ok
        ? `Точно! «${correct}» — правильна відповідь.${customExplanation ? ` ${customExplanation}` : ''}`
        : `Не зовсім: правильна відповідь — «${correct}».${customExplanation ? ` ${customExplanation}` : ''}`,
    });
    if (wordIdToLog > 0) {
      await apiFetch('/api/exercises/attempt', {
        method: 'POST',
        body: JSON.stringify({
          wordId: wordIdToLog,
          exerciseType: type,
          userAnswer: picked,
          isCorrect: ok,
        }),
      })
        .then(() => onRefresh())
        .catch(() => {});
    }
  };

  const handleTypedSubmit = async (mode: 'spelling_audio') => {
    if (!currentDrillWord || !typedAnswer.trim() || exResult) return;
    const expected = currentDrillWord.en;
    const check = checkTypedWordMatch(typedAnswer, expected);
    const label = 'Диктант і правопис';
    logSessionEntry({
      wordId: currentDrillWord.id,
      en: currentDrillWord.en,
      uk: currentDrillWord.uk,
      exerciseType: label,
      ok: check.ok,
      userAnswer: typedAnswer.trim(),
      expectedAnswer: check.normalizedExpected,
    });
    setExResult({
      ok: check.ok,
      msg: check.ok
        ? `Бездоганно! «${check.normalizedExpected}» — ${currentDrillWord.uk}.`
        : `Твій варіант: «${typedAnswer.trim()}» · Правильно: «${check.normalizedExpected}» (${currentDrillWord.uk}).`,
    });
    if (currentDrillWord.id > 0) {
      await apiFetch('/api/exercises/attempt', {
        method: 'POST',
        body: JSON.stringify({
          wordId: currentDrillWord.id,
          exerciseType: mode,
          userAnswer: typedAnswer.trim(),
          isCorrect: check.ok,
        }),
      })
        .then(() => onRefresh())
        .catch(() => {});
    }
  };

  const handleSaveCommonMistakeToLog = async (q: {
    sentenceWithGapEn: string;
    wrongSampleEn: string;
    correctOption: string;
    explanationUk: string;
    ruleUk: string;
  }) => {
    await apiFetch('/api/mistakes', {
      method: 'POST',
      body: JSON.stringify({
        originalText: q.sentenceWithGapEn,
        userFragment: q.wrongSampleEn,
        correction: q.correctOption,
        explanationUk: q.explanationUk,
        ruleUk: q.ruleUk,
      }),
    });
    setMistakeSavedNotice('Збережено у вкладку «Помилки» ✓');
    await loadWorkspaceData();
  };

  const handleMatchUkTap = async (ukWord: WordItem) => {
    if (matchSelectedEn === null) return;
    const enWord = matchBatch.find((w) => w.id === matchSelectedEn);
    if (matchSelectedEn === ukWord.id) {
      setMatchedIds((prev) => [...prev, ukWord.id]);
      setMatchSelectedEn(null);
      setMatchErrorId(null);
      logSessionEntry({
        wordId: ukWord.id,
        en: ukWord.en,
        uk: ukWord.uk,
        exerciseType: 'Відповідник',
        ok: true,
        userAnswer: ukWord.uk,
        expectedAnswer: ukWord.uk,
      });
      if (ukWord.id > 0) {
        await apiFetch('/api/exercises/attempt', {
          method: 'POST',
          body: JSON.stringify({
            wordId: ukWord.id,
            exerciseType: 'match_pairs',
            userAnswer: ukWord.uk,
            isCorrect: true,
          }),
        })
          .then(() => onRefresh())
          .catch(() => {});
      }
    } else {
      setMatchErrorId(ukWord.id);
      if (enWord) {
        logSessionEntry({
          wordId: enWord.id,
          en: enWord.en,
          uk: enWord.uk,
          exerciseType: 'Відповідник',
          ok: false,
          userAnswer: ukWord.uk,
          expectedAnswer: enWord.uk,
        });
      }
      if (matchSelectedEn > 0) {
        await apiFetch('/api/exercises/attempt', {
          method: 'POST',
          body: JSON.stringify({
            wordId: matchSelectedEn,
            exerciseType: 'match_pairs',
            userAnswer: ukWord.uk,
            isCorrect: false,
          }),
        })
          .then(() => onRefresh())
          .catch(() => {});
      }
      setTimeout(() => setMatchErrorId(null), 700);
    }
  };

  // Passage generation & check
  const handleGeneratePassage = async () => {
    setPassageGenerating(true);
    setTransResult(null);
    setUserTranslation('');
    setShowPassageIdeal(false);
    try {
      const res = await apiFetch<{
        titleUk?: string;
        textUk?: string;
        titleEn?: string;
        textEn?: string;
        usedWords?: string[];
        idealEn?: string;
        notesUk?: string;
      }>('/api/exercises/generate-passage', {
        method: 'POST',
        body: JSON.stringify({ direction: transDirection, topic: transTopic }),
      });
      setSourceText(res.textUk || res.textEn || '');
      setPassageMeta({
        usedWords: res.usedWords || [],
        idealEn: res.idealEn,
        notesUk: res.notesUk,
      });
    } catch {
      setSourceText(
        'Хоча ще рік тому ми сумнівалися, чи зміниться наш підхід до складних розмов, сьогодні стає зрозуміло, наскільки впевненіше ми звучатимемо, якщо звертатимемо увагу на точні прийменники й артиклі.'
      );
    } finally {
      setPassageGenerating(false);
    }
  };

  const handleCheckTranslation = async (disagreeText?: string) => {
    if (!sourceText.trim() || !userTranslation.trim()) return;
    setTransChecking(true);
    try {
      const res = await apiFetch<{ overallSummaryUk: string; sentences: SentenceCheckItem[] }>(
        '/api/exercises/check-translation',
        {
          method: 'POST',
          body: JSON.stringify({
            sourceText: sourceText.trim(),
            userTranslation: userTranslation.trim(),
            direction: transDirection,
            disagreeReason: disagreeText,
          }),
        }
      );
      setTransResult(res);
      setDisagreeOpenIdx(null);
      setDisagreeReason('');
      await loadWorkspaceData();
    } finally {
      setTransChecking(false);
    }
  };

  // Questions generation & instant per-question check
  const handleGenerateQuestions = async () => {
    setQuestionLoading(true);
    setQuestionResults({});
    try {
      const res = await apiFetch<{ items: QuestionDrillItem[] }>(
        '/api/exercises/generate-question-drill',
        { method: 'POST', body: JSON.stringify({}) }
      );
      setQuestionItems(res.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setQuestionLoading(false);
    }
  };

  const handleCheckSingleQuestion = async (item: QuestionDrillItem) => {
    const ans = (questionAnswers[item.id] || '').trim();
    if (!ans) return;
    setQuestionCheckingId(item.id);
    try {
      const res = await apiFetch<SingleTranslationCheckResult>('/api/exercises/check-question', {
        method: 'POST',
        body: JSON.stringify({
          promptUk: item.promptUk,
          idealEn: item.idealEn,
          grammarFocusUk: item.grammarFocusUk,
          userAnswer: ans,
        }),
      });
      setQuestionResults((prev) => ({ ...prev, [item.id]: res }));
      await loadWorkspaceData();
    } finally {
      setQuestionCheckingId(null);
    }
  };

  // Phrases generation & instant check
  const handleGeneratePhrases = async () => {
    setPhraseLoading(true);
    setPhraseResults({});
    try {
      const res = await apiFetch<{ items: PhraseDrillItem[] }>(
        '/api/exercises/generate-phrase-drill',
        { method: 'POST', body: JSON.stringify({}) }
      );
      setPhraseItems(res.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setPhraseLoading(false);
    }
  };

  const handleCheckSinglePhrase = async (item: PhraseDrillItem) => {
    const ans = (phraseAnswers[item.id] || '').trim();
    if (!ans) return;
    setPhraseCheckingId(item.id);
    try {
      const res = await apiFetch<SingleTranslationCheckResult>('/api/exercises/check-phrase', {
        method: 'POST',
        body: JSON.stringify({
          promptUk: item.promptUk,
          idealEn: item.idealEn,
          phraseEn: item.phraseEn,
          userAnswer: ans,
        }),
      });
      setPhraseResults((prev) => ({ ...prev, [item.id]: res }));
      await loadWorkspaceData();
    } finally {
      setPhraseCheckingId(null);
    }
  };

  // Tutor Feedback File Upload + Submission
  const submitTutorFeedbackText = async (rawText: string, fileName?: string) => {
    if (!rawText.trim()) return;
    setTutorAnalyzing(true);
    setTutorError(null);
    setTutorSubmitNotice(null);
    try {
      const res = await apiFetch<{
        foundCount?: number;
        processedCount?: number;
        skippedPreviousCount?: number;
        newProposalsCount?: number;
        allDuplicates?: boolean;
        addedWords?: Array<{ en: string }>;
      }>('/api/tutor-feedback', {
        method: 'POST',
        body: JSON.stringify({
          rawText: rawText.trim(),
          fileName: fileName || uploadedFileName || undefined,
        }),
      });
      if (res.allDuplicates) {
        setTutorSubmitNotice(
          'Усі слова, правила та пропозиції з цього файлу вже є в базі — дублікати проігноровано.'
        );
      } else {
        const found = res.foundCount ?? res.addedWords?.length ?? 0;
        const processed = res.processedCount ?? res.addedWords?.length ?? 0;
        const skipped = res.skippedPreviousCount ?? 0;
        const newProps = res.newProposalsCount ?? 0;
        setTutorSubmitNotice(
          `Знайдено у файлі: ${found} · Додано нових слів: ${processed}${
            skipped > 0 ? ` · Пропущено повторів: ${skipped}` : ''
          }${newProps > 0 ? ` · Нових ідей/правил для створення: ${newProps}` : ''}.`
        );
      }
      setTutorInput('');
      setUploadedFileName(null);
      await loadWorkspaceData();
      onRefresh();
    } catch (err: unknown) {
      setTutorError(err instanceof Error ? err.message : 'Не вдалося проаналізувати фідбек');
    } finally {
      setTutorAnalyzing(false);
    }
  };

  const handleSubmitTutorFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitTutorFeedbackText(tutorInput, uploadedFileName || undefined);
  };

  const handleTutorFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTutorError(null);
    try {
      const text = await file.text();
      setTutorInput(text);
      setUploadedFileName(file.name);
    } catch {
      setTutorError('Не вдалося прочитати вибраний файл.');
    }
    e.target.value = '';
  };

  const handleWeeklyMdUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await submitTutorFeedbackText(text, file.name);
    } finally {
      e.target.value = '';
    }
  };

  const handleImportBuiltinLatestMd = async () => {
    setImportingBuiltinMd(true);
    try {
      const r = await fetch(BUILTIN_LATEST_MD_FEEDBACK_URL);
      if (r.ok) {
        const mdText = await r.text();
        await submitTutorFeedbackText(mdText, 'English_feedback_grades_debate_Nov_30.md');
      }
    } finally {
      setImportingBuiltinMd(false);
    }
  };

  const handleToggleProposal = async (p: DeveloperProposalItem) => {
    await apiFetch(`/api/developer/proposals/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: p.status === 'done' ? 'pending' : 'done' }),
    });
    await loadWorkspaceData();
  };

  const handleDeleteProposal = async (id: number) => {
    await apiFetch(`/api/developer/proposals/${id}`, { method: 'DELETE' });
    await loadWorkspaceData();
  };

  const handleDeleteTutorFeedback = async (id: number) => {
    await apiFetch(`/api/tutor-feedback/${id}`, { method: 'DELETE' });
    await loadWorkspaceData();
    onRefresh();
  };

  const handleResolveMistake = async (id: number) => {
    await apiFetch(`/api/mistakes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ resolved: true }),
    });
    await loadWorkspaceData();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800"
            aria-label="Назад"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-50">
              Англійська
            </h1>
            <p className="text-xs text-slate-400">
              Нові слова та повторення · Англійська IPA-транскрипція · Текст і питання · Фрази · Фідбек репетитора
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowTaskModal(true)}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-600 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Додати завдання
          </button>
          <button
            onClick={() => setShowNoteModal(true)}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <FileText className="h-4 w-4" />
            Нотатка
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl bg-slate-900 border border-slate-800 p-1.5">
        {[
          { id: 'daily', label: `Слова дня (${newWordsList.length}+${reviewWordsList.length})` },
          { id: 'grammar', label: `Граматика і лайфхаки (${DETAILED_GRAMMAR_RULES.length})` },
          { id: 'words_practice', label: `9 вправ (${userWords.length})` },
          { id: 'translation', label: 'Текст і питання (UK→EN)' },
          { id: 'phrases', label: 'Фрази й вирази' },
          { id: 'tutor_feedback', label: `Фідбек репетитора (${tutorHistory.length})` },
          { id: 'weekly', label: 'Тема тижня' },
          { id: 'mistakes', label: `Помилки (${mistakesList.filter((m) => !m.resolved).length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as EnglishTab)}
            className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === t.id
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {manualAddMsg && (
        <div className="rounded-xl border border-emerald-900 bg-emerald-950/50 px-4 py-3 text-xs font-medium text-emerald-300">
          {manualAddMsg}
        </div>
      )}

      {/* TAB: DETAILED GRAMMAR & LIFEHACKS */}
      {tab === 'grammar' && (
        <GrammarPracticeTab
          accent={dashboard.user.accent}
          completedRuleIds={dashboard.user.grammarCompletedIdsJson || []}
          tutorHistory={tutorHistory}
          onRefresh={onRefresh}
        />
      )}

      {/* TAB 1: DAILY ENGLISH */}
      {tab === 'daily' && (
        <div className="space-y-5">
          {latestFeedback && (
            <div className="rounded-2xl border border-emerald-900/60 bg-emerald-950/25 p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Brain className="h-4 w-4 text-emerald-400" />
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Останній аналіз фідбеку репетитора ({latestFeedback.date})
                  </p>
                </div>
                <button
                  onClick={() => setTab('tutor_feedback')}
                  className="text-xs font-semibold text-emerald-400 underline"
                >
                  Усі деталі й новий файл фідбеку →
                </button>
              </div>
              <p className="text-sm font-semibold text-slate-100">
                Наступний урок: {latestFeedback.nextLessonTopicUk}
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">{latestFeedback.summaryUk}</p>
              <p className="text-xs font-semibold text-emerald-300 tabular-nums">
                Знайдено у фідбеку: {latestFeedback.foundCount ?? latestFeedback.wordsToAddJson?.length ?? 0} · Опрацьовано:{' '}
                {latestFeedback.processedCount ?? latestFeedback.wordsToAddJson?.length ?? 0}
                {(latestFeedback.skippedPreviousCount ?? 0) > 0
                  ? ` · Пропущено вже відомих: ${latestFeedback.skippedPreviousCount}`
                  : ''}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => {
                setPoolFilter('new_words');
                resetPracticeProgress();
                setTab('words_practice');
              }}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-left hover:border-emerald-600 transition-colors"
            >
              <p className="text-xs font-semibold text-emerald-400">
                Крок 1 · Нові слова й вирази
              </p>
              <p className="mt-1 text-base font-bold text-slate-100">
                Вчити {newWordsList.length} нових у 9 вправах
              </p>
            </button>
            <button
              onClick={() => {
                setPoolFilter('errors_priority');
                resetPracticeProgress();
                setTab('words_practice');
              }}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-left hover:border-emerald-600 transition-colors"
            >
              <p className="text-xs font-semibold text-emerald-400">
                Крок 2 · Помилки і повторення
              </p>
              <p className="mt-1 text-base font-bold text-slate-100">
                Пріоритет слів, де є помилки
              </p>
            </button>
            <button
              onClick={() => setTab('translation')}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-left hover:border-emerald-600 transition-colors"
            >
              <p className="text-xs font-semibold text-emerald-400">
                Крок 3 · Правила репетитора на практиці
              </p>
              <p className="mt-1 text-base font-bold text-slate-100">
                Перекласти текст і питання
              </p>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* New Words List */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-100">
                  Вивчення нових слів і виразів ({newWordsList.length})
                </h2>
                <span className="text-xs text-slate-400">Цілі фрази + IPA</span>
              </div>
              {newWordsList.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">
                  Нових слів поки немає. Додай у вкладці «Словник» або завантаж фідбек репетитора.
                </p>
              ) : (
                <ul className="divide-y divide-slate-800">
                  {newWordsList.map((w) => (
                    <li key={w.id} className="py-3 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-bold text-slate-50 leading-snug break-words">
                            {w.en}
                          </p>
                          {w.ipa && (
                            <p className="mt-0.5 font-mono-script text-xs text-emerald-400">
                              {w.ipa}
                            </p>
                          )}
                          <p className="mt-1 text-sm text-slate-300 leading-snug break-words">{w.uk}</p>
                          <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                            {(() => {
                              const reps = getWordPracticeCount(w);
                              return reps === 0
                                ? '0 повторень · у пріоритеті'
                                : `Повторень: ${reps}×`;
                            })()}
                            {w.frequencyLabel ? ` · ${w.frequencyLabel}` : ''}
                          </p>
                          {w.examplesJson?.[0]?.en && (
                            <p className="mt-1 text-xs text-slate-400 italic">
                              {w.examplesJson[0].en}
                            </p>
                          )}
                          {w.whereFound && (
                            <p className="mt-0.5 text-[11px] text-slate-500">{w.whereFound}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => speakEnglishWord(w.en, dashboard.user.accent, w.audioUrl)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-emerald-400"
                            aria-label={`Озвучити ${w.en}`}
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openQuickEdit(w)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                            aria-label={`Редагувати ${w.en}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteWordInline(w.id)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-rose-400 hover:bg-rose-950/50"
                            aria-label={`Видалити ${w.en}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Review Words List */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-100">
                  Повторення слів зі словника ({reviewWordsList.length})
                </h2>
                <span className="text-xs text-slate-400">Раніше додані / FSRS</span>
              </div>
              {reviewWordsList.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">
                  Тут з’являтимуться твої раніше вивчені слова зі словника за інтервальним повторенням.
                </p>
              ) : (
                <ul className="divide-y divide-slate-800">
                  {reviewWordsList.map((w) => (
                    <li key={w.id} className="py-3 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-bold text-slate-50 leading-snug break-words">
                            {w.en}
                          </p>
                          {w.ipa && (
                            <p className="mt-0.5 font-mono-script text-xs text-emerald-400">
                              {w.ipa}
                            </p>
                          )}
                          <p className="mt-1 text-sm text-slate-300 leading-snug break-words">{w.uk}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                            {w.frequencyLabel} · стан: {w.status}
                            {(() => {
                              const reps = getWordPracticeCount(w);
                              const st = getWordAttemptStats(w);
                              return (
                                <>
                                  {' · '}
                                  <span className={reps === 0 ? 'text-amber-300' : 'text-slate-300'}>
                                    {reps === 0 ? '0 повторень' : `Повторень: ${reps}×`}
                                  </span>
                                  {st.correctCount + st.wrongCount > 0
                                    ? ` (✓${st.correctCount} ✗${st.wrongCount})`
                                    : ''}
                                </>
                              );
                            })()}
                            {getWordErrorPriorityScore(w) >= 40 ? ' · пріоритет на повторення' : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => speakEnglishWord(w.en, dashboard.user.accent, w.audioUrl)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-emerald-400"
                            aria-label={`Озвучити ${w.en}`}
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openQuickEdit(w)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                            aria-label={`Редагувати ${w.en}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteWordInline(w.id)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-rose-400 hover:bg-rose-950/50"
                            aria-label={`Видалити ${w.en}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Dynamic Tutor Grammar Rules & Drills from Latest Feedback */}
          {latestFeedback?.rulesJson && latestFeedback.rulesJson.length > 0 && (
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-100">
                    Правила й дрили за фідбеком репетитора ({latestFeedback.rulesJson.length})
                  </h2>
                  <p className="text-xs text-slate-400">
                    Автоматично враховуються у генерації текстів, питань та тренажері «Типові помилки».
                  </p>
                </div>
                <button
                  onClick={() => setTab('translation')}
                  className="text-xs font-semibold text-emerald-400 hover:underline"
                >
                  Тренувати в реченнях →
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {latestFeedback.rulesJson.map((rule, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2"
                  >
                    <p className="text-sm font-bold text-slate-100">
                      {idx + 1}. {rule.titleUk}
                    </p>
                    {rule.wrongEn && rule.wrongEn !== '—' && (
                      <div className="text-xs space-y-0.5">
                        <p className="text-rose-300">✗ {rule.wrongEn}</p>
                        <p className="font-semibold text-emerald-400">✓ {rule.betterEn}</p>
                      </div>
                    )}
                    <p className="text-xs text-slate-300 leading-relaxed">{rule.ruleUk}</p>
                    {rule.drillEn && (
                      <p className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 border border-slate-800">
                        <strong>Drill:</strong> {rule.drillEn}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: 6 WORD LEARNING EXERCISES */}
      {tab === 'words_practice' && (
        <div className="space-y-5">
          {/* Controls: Pool Scope, Category Filter, Custom Word Count */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-4">
            {/* Row 1: Pool Scope */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {POOL_FILTERS.map((pf) => (
                  <button
                    key={pf.id}
                    onClick={() => {
                      setPoolFilter(pf.id);
                      resetPracticeProgress();
                    }}
                    className={`min-h-[36px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      poolFilter === pf.id
                        ? 'bg-slate-100 text-slate-900'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {pf.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-400 tabular-nums">
                Знайдено в категорії: {filteredSortedPool.length} · У вправі: {practiceWords.length}
              </span>
            </div>

            {/* Row 2: POS & Frequency Category Filters (live intersection counts with Pool Filter!) */}
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_FILTERS.map((cf) => {
                const count =
                  cf.id === 'all'
                    ? baseAfterPoolFilter.length
                    : baseAfterPoolFilter.filter((w) => getWordPracticeCategories(w).includes(cf.id)).length;
                return (
                  <button
                    key={cf.id}
                    onClick={() => {
                      setCategoryFilter(cf.id);
                      resetPracticeProgress();
                    }}
                    className={`min-h-[34px] rounded-xl px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      categoryFilter === cf.id
                        ? 'bg-emerald-700 text-white'
                        : 'border border-slate-800 bg-slate-950/60 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {cf.label} ({count})
                  </button>
                );
              })}
            </div>

            {/* Row 2b: Dictionary Topic / Section Filters */}
            {availableTopicFilters.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                  Тема зі словника:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTopicFilter('all');
                    resetPracticeProgress();
                  }}
                  className={`min-h-[30px] rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    topicFilter === 'all'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-950/60 border border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  Усі теми
                </button>
                {availableTopicFilters.slice(0, 12).map((tf) => {
                  const tfLower = tf.name.toLowerCase();
                  const countInPool = baseAfterPoolFilter.filter((w) =>
                    (w.categories || []).some((c) => c.name.trim().toLowerCase() === tfLower)
                  ).length;
                  return (
                    <button
                      key={tf.name}
                      type="button"
                      onClick={() => {
                        setTopicFilter(tf.name);
                        resetPracticeProgress();
                      }}
                      className={`min-h-[30px] rounded-lg px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap tabular-nums ${
                        topicFilter.toLowerCase() === tfLower
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-950/60 border border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {tf.name} ({countInPool})
                    </button>
                  );
                })}
              </div>
            )}

            {/* Row 3: Word Count Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-400">
                  Скільки слів взяти на тренування (пріоритет — з помилками та 0 повторень):
                </span>
                {[5, 10, 15, 20].map((cnt) => (
                  <button
                    key={cnt}
                    onClick={() => {
                      setPracticeCount(cnt);
                      resetPracticeProgress();
                    }}
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold tabular-nums transition-colors ${
                      practiceCount === cnt
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setPracticeCount(0);
                    resetPracticeProgress();
                  }}
                  className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                    practiceCount === 0
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Усі ({filteredSortedPool.length})
                </button>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={practiceCount === 0 ? filteredSortedPool.length || '' : practiceCount}
                  onChange={(e) => {
                    const val = Math.max(1, Number(e.target.value) || 1);
                    setPracticeCount(val);
                    resetPracticeProgress();
                  }}
                  aria-label="Своя кількість слів"
                  className="w-20 min-h-[34px] rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-center text-xs font-semibold text-slate-100 tabular-nums"
                />
              </div>
              <span className="text-[11px] text-slate-400">
                Показ англійської IPA без української транслітерації
              </span>
            </div>
          </div>

          {/* Focus on Mistakes Banner if filtered to mistake words */}
          {onlyMistakesWordIds && onlyMistakesWordIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-900/70 bg-rose-950/30 px-4 py-3 text-xs">
              <span className="font-semibold text-rose-200 tabular-nums">
                Режим роботи над помилками: вибрано {onlyMistakesWordIds.length} проблемних слів із твоєї сесії.
              </span>
              <button
                type="button"
                onClick={() => {
                  setOnlyMistakesWordIds(null);
                  resetPracticeProgress();
                }}
                className="min-h-[32px] rounded-lg border border-rose-700/70 px-3 font-semibold text-rose-200 hover:bg-rose-950/60"
              >
                Показати всі слова
              </button>
            </div>
          )}

          {/* Organized Exercise Group Switcher (9 exercises across 3 functional groups) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3.5 space-y-2.5">
            {(
              [
                {
                  group: 'Памʼять, свайп і пара',
                  items: [
                    { id: 'flipcards', label: '1. Картки (Свайп ← / →)' },
                    { id: 'match_pairs', label: `2. Відповідник · зникають (${practiceWords.length})` },
                  ],
                },
                {
                  group: 'Контекст, синоніми й колокації',
                  items: [
                    { id: 'fill_blank', label: '3. Контекстний тест' },
                    { id: 'synonyms', label: `4. Синоніми (${synonymDeck.length})` },
                    { id: 'antonyms', label: `5. Антоніми (${antonymDeck.length})` },
                    { id: 'collocations_build', label: '6. Колокації й прийменники' },
                  ],
                },
                {
                  group: 'Диктант, виправлення й пастки',
                  items: [
                    { id: 'spelling_audio', label: '7. Аудіо-диктант і правопис' },
                    { id: 'error_spot', label: `8. Знайди й виправ помилку (${errorSpotQuestions.length})` },
                    { id: 'common_mistakes_drill', label: `9. Типові пастки (${allCommonMistakes.length})` },
                  ],
                },
              ] as Array<{ group: string; items: Array<{ id: WordExerciseMode; label: string }> }>
            ).map((grp) => (
              <div key={grp.group} className="flex flex-wrap items-center gap-1.5">
                <span className="min-w-[205px] text-[11px] font-semibold uppercase tracking-wider text-slate-400 pr-2">
                  {grp.group}
                </span>
                {grp.items.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setExMode(m.id);
                      setSelectedOption(null);
                      setExResult(null);
                      setTypedAnswer('');
                      setShowSpellingHint(false);
                      setShowDictationTranslation(false);
                      setMistakeSavedNotice(null);
                      setIsFlipped(false);
                    }}
                    className={`min-h-[36px] rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      exMode === m.id
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-950/60 border border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            ))}
          </div>

          {/* Repetition Feedback Log: Правильно vs Помилки */}
          {sessionResults.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
                  <span className="font-semibold text-slate-200">
                    Журнал повторення ({sessionResults.length})
                  </span>
                  <span className="font-semibold text-emerald-400">
                    ✓ Правильно: {sessionResults.filter((r) => r.ok).length}
                  </span>
                  <span className="font-semibold text-rose-400">
                    ✗ Помилки: {sessionResults.filter((r) => !r.ok).length}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {sessionResults.some((r) => !r.ok && r.wordId > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        const errIds = Array.from(
                          new Set(
                            sessionResults
                              .filter((r) => !r.ok && r.wordId > 0)
                              .map((r) => r.wordId)
                          )
                        );
                        setOnlyMistakesWordIds(errIds);
                        resetPracticeProgress();
                      }}
                      className="min-h-[34px] rounded-lg bg-rose-700/80 px-3 text-xs font-semibold text-white hover:bg-rose-600 whitespace-nowrap"
                    >
                      Повторити лише помилки
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowSessionBreakdown((v) => !v)}
                    className="min-h-[34px] rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                  >
                    {showSessionBreakdown ? 'Згорнути деталі' : 'Що правильно / що ні'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSessionResults([])}
                    className="min-h-[34px] rounded-lg px-2 text-xs text-slate-400 hover:text-slate-200"
                  >
                    Очистити
                  </button>
                </div>
              </div>

              {showSessionBreakdown && (
                <ul className="divide-y divide-slate-800 max-h-60 overflow-y-auto border-t border-slate-800 pt-2">
                  {sessionResults.map((entry) => (
                    <li
                      key={entry.id}
                      className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span
                          className={`font-bold mr-2 ${
                            entry.ok ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {entry.ok ? '✓' : '✗'}
                        </span>
                        <span className="font-semibold text-slate-100">{entry.en}</span>
                        {entry.uk && (
                          <span className="text-slate-400"> ({entry.uk})</span>
                        )}
                        <span className="text-slate-500"> · {entry.exerciseType}</span>
                      </div>
                      <div className="text-right tabular-nums">
                        {entry.ok ? (
                          <span className="text-emerald-300">{entry.userAnswer}</span>
                        ) : (
                          <span className="text-rose-300">
                            твоя відповідь: «{entry.userAnswer}» → правильно: «{entry.expectedAnswer}»
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {practiceWords.length === 0 && exMode !== 'common_mistakes_drill' && exMode !== 'error_spot' ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center space-y-4">
              <Layers className="h-8 w-8 mx-auto text-emerald-400" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-100">
                  {userWords.length === 0
                    ? 'Твій особистий словник поки порожній'
                    : 'У цьому поєднанні фільтрів слів поки немає'}
                </h3>
                <p className="text-sm text-slate-400 max-w-lg mx-auto">
                  {userWords.length === 0
                    ? 'Додай слова у «Словнику» або завантаж .md / .txt файл фідбеку від репетитора. Поки що можеш протестувати вправи на демо-наборі або відкрити вправу «8. Знайди й виправ помилку» / «9. Типові пастки».'
                    : 'У вибраній комбінації (наприклад, «Повторення» або «Погано знаю» + конкретна категорія чи тема) зараз 0 слів.'}
                </p>
              </div>
              {userWords.length === 0 ? (
                <button
                  onClick={() => setUseDemoSample(true)}
                  className="min-h-[44px] rounded-xl bg-slate-100 px-5 text-xs font-semibold text-slate-900"
                >
                  Спробувати 9 вправ на демо-прикладі
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {poolFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => {
                        setPoolFilter('all');
                        resetPracticeProgress();
                      }}
                      className="min-h-[40px] rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-600"
                    >
                      Показати всі слова цієї категорії
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setPoolFilter('all');
                      setCategoryFilter('all');
                      setTopicFilter('all');
                      setOnlyMistakesWordIds(null);
                      resetPracticeProgress();
                    }}
                    className="min-h-[40px] rounded-xl border border-slate-700 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                  >
                    Скинути всі фільтри
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {useDemoSample && userWords.length === 0 && (
                <div className="flex items-center justify-between rounded-xl border border-amber-900 bg-amber-950/40 px-4 py-2.5 text-xs text-amber-200">
                  <span>Режим попереднього перегляду вправ (демо-слова не додаються у твій словник).</span>
                  <button onClick={() => setUseDemoSample(false)} className="font-semibold underline">
                    Сховати демо
                  </button>
                </div>
              )}

              {/* EXERCISE 1: TINDER-STYLE SWIPE FLASHCARDS (← НЕ ЗНАЮ / ЗНАЮ → + FLIP) */}
              {exMode === 'flipcards' && currentFlipCard && (
                <div className="mx-auto max-w-xl space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                    <span>
                      Картка {(cardIndex % flipDeck.length) + 1} з {flipDeck.length}
                      {(() => {
                        const reps = getWordPracticeCount(currentFlipCard.word);
                        const st = getWordAttemptStats(currentFlipCard.word);
                        return (
                          <>
                            {' · '}
                            <span className={reps === 0 ? 'text-amber-300 font-semibold' : 'text-slate-200'}>
                              {reps === 0 ? '0 повторень (нове)' : `Повторень: ${reps}×`}
                            </span>
                            {st.correctCount + st.wrongCount > 0
                              ? ` (✓${st.correctCount} ✗${st.wrongCount})`
                              : ''}
                          </>
                        );
                      })()}
                    </span>
                    <div className="flex items-center gap-3">
                      {currentFlipCard.word.id > 0 && (
                        <button
                          type="button"
                          disabled={expandingCardId === currentFlipCard.word.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleExpandFlashcard(currentFlipCard.word.id);
                          }}
                          className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-semibold disabled:opacity-50"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          {expandingCardId === currentFlipCard.word.id ? 'Розширюю...' : 'Розширити картку'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          speakEnglishWord(
                            currentFlipCard.word.en,
                            dashboard.user.accent,
                            currentFlipCard.word.audioUrl
                          )
                        }
                        className="inline-flex items-center gap-1 text-slate-300 hover:text-emerald-400"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Озвучити
                      </button>
                    </div>
                  </div>

                  <div
                    className="flip-perspective touch-pan-y select-none overflow-hidden rounded-2xl"
                    onPointerDown={(e) => {
                      if (swipeState.exiting) return;
                      if ((e.target as HTMLElement).closest('button')) return;
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      setSwipeState({
                        active: true,
                        startX: e.clientX,
                        startY: e.clientY,
                        dx: 0,
                        dy: 0,
                        exiting: null,
                      });
                    }}
                    onPointerMove={(e) => {
                      if (!swipeState.active || swipeState.exiting) return;
                      setSwipeState((prev) => ({
                        ...prev,
                        dx: e.clientX - prev.startX,
                        dy: e.clientY - prev.startY,
                      }));
                    }}
                    onPointerUp={() => {
                      if (!swipeState.active || swipeState.exiting) return;
                      const { dx, dy } = swipeState;
                      if (dx <= -75) {
                        triggerSwipeCommit('left');
                      } else if (dx >= 75) {
                        triggerSwipeCommit('right');
                      } else {
                        setSwipeState({ active: false, startX: 0, startY: 0, dx: 0, dy: 0, exiting: null });
                        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
                          setIsFlipped((v) => !v);
                        }
                      }
                    }}
                    onPointerCancel={() => {
                      setSwipeState({ active: false, startX: 0, startY: 0, dx: 0, dy: 0, exiting: null });
                    }}
                  >
                    <div
                      style={{
                        transform: `translateX(${swipeState.dx}px) rotate(${(swipeState.dx / 22).toFixed(2)}deg)`,
                        opacity: swipeState.exiting
                          ? 0
                          : Math.max(0.55, 1 - Math.abs(swipeState.dx) / 480),
                        transition: swipeState.active
                          ? 'none'
                          : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
                      }}
                      className="relative"
                    >
                      {/* Live Swipe Stamps */}
                      {swipeState.dx <= -20 && (
                        <div className="pointer-events-none absolute top-4 right-4 z-20 rounded-xl border-2 border-rose-500 bg-rose-950/90 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-rose-300 rotate-6">
                          ← Не знаю
                        </div>
                      )}
                      {swipeState.dx >= 20 && (
                        <div className="pointer-events-none absolute top-4 left-4 z-20 rounded-xl border-2 border-emerald-400 bg-emerald-950/90 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-300 -rotate-6">
                          Знаю →
                        </div>
                      )}

                      <div
                        className={`flip-inner cursor-grab active:cursor-grabbing min-h-[300px] w-full ${
                          isFlipped ? 'is-flipped' : ''
                        }`}
                      >
                        <div className="flip-face absolute inset-0 rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-8 flex flex-col items-center justify-center text-center">
                          <p className="text-[11px] uppercase tracking-wider text-slate-400 mb-3">
                            Свайпай вліво (Не знаю) · вправо (Знаю) · тапни щоб перевернути
                          </p>
                          <h3 className="text-2xl sm:text-3xl font-bold text-slate-50 leading-snug break-words">
                            {currentFlipCard.word.en}
                          </h3>
                          {currentFlipCard.word.ipa && (
                            <p className="mt-3 font-mono-script text-base text-emerald-400">
                              {currentFlipCard.word.ipa}
                            </p>
                          )}
                          {currentFlipCard.word.partOfSpeech && (
                            <p className="mt-1.5 text-xs text-slate-400">
                              {currentFlipCard.word.partOfSpeech}
                            </p>
                          )}
                          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                            <RotateCw className="h-3.5 w-3.5" />
                            Перевернути
                          </span>
                        </div>

                        <div className="flip-face flip-face-back absolute inset-0 rounded-2xl border border-emerald-900/60 bg-slate-900 p-6 sm:p-8 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs text-slate-400">
                                {currentFlipCard.word.en} {currentFlipCard.word.ipa || ''}
                              </span>
                              <span className="text-xs text-emerald-400 font-medium">
                                Тапни, щоб повернути
                              </span>
                            </div>
                            <h3 className="mt-2 text-2xl font-bold text-slate-50">
                              {currentFlipCard.word.uk}
                            </h3>
                            {currentFlipCard.word.examplesJson?.[0] && (
                              <p className="mt-3 text-sm text-slate-300">
                                “{currentFlipCard.word.examplesJson[0].en}”
                              </p>
                            )}
                          </div>
                          {(() => {
                            const mergedSyns = getAllSynonymsForWord(currentFlipCard.word);
                            const mergedAnts = getAllAntonymsForWord(currentFlipCard.word);
                            return (
                              <div className="pt-3 border-t border-slate-800 text-xs text-slate-400 space-y-1">
                                {mergedSyns.length > 0 && (
                                  <p>
                                    Синоніми:{' '}
                                    <span className="text-slate-200">
                                      {mergedSyns.map((s) => s.synonymEn).join(', ')}
                                    </span>
                                  </p>
                                )}
                                {mergedAnts.length > 0 && (
                                  <p>
                                    Антоніми:{' '}
                                    <span className="text-slate-200">
                                      {mergedAnts.join(', ')}
                                    </span>
                                  </p>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Clean 3-Control Bottom Bar (always accessible + keyboard ← Space →) */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => triggerSwipeCommit('left')}
                      className="min-h-[46px] rounded-xl border border-rose-800/70 bg-rose-950/30 px-3 text-xs sm:text-sm font-semibold text-rose-200 hover:bg-rose-950/60 transition-colors"
                    >
                      ← Не знаю
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsFlipped((v) => !v)}
                      className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs sm:text-sm font-semibold text-slate-100 hover:bg-slate-800 transition-colors"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      Перевернути
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerSwipeCommit('right')}
                      className="min-h-[46px] rounded-xl bg-emerald-700 px-3 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-600 transition-colors"
                    >
                      Знаю →
                    </button>
                  </div>
                </div>
              )}

              {/* EXERCISE 3: CLOZE CONTEXT TEST (NO UPFRONT UKRAINIAN SPOILER!) */}
              {exMode === 'fill_blank' && currentDrillWord && blankQuestion && (
                <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                    <span>
                      Контекстний тест ({(exIdx % practiceWords.length) + 1} з {practiceWords.length})
                      {` · Повторень: ${getWordPracticeCount(currentDrillWord)}×`}
                    </span>
                    <span>
                      {currentDrillWord.partOfSpeech ? `${currentDrillWord.partOfSpeech} · ` : ''}
                      {currentDrillWord.frequencyLabel}
                    </span>
                  </div>
                  <p className="text-lg font-semibold leading-relaxed text-slate-50">
                    {blankQuestion.sentenceWithBlank}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {blankQuestion.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(exResult)}
                        onClick={() =>
                          void handleOptionAnswer(
                            opt,
                            blankQuestion.correct,
                            'fill_blank',
                            currentDrillWord.id,
                            blankQuestion.explanationUk
                          )
                        }
                        className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold text-left transition-colors ${
                          selectedOption === opt
                            ? opt.toLowerCase() === blankQuestion.correct.toLowerCase()
                              ? 'border-emerald-600 bg-emerald-950/50 text-emerald-200'
                              : 'border-rose-500 bg-rose-950/50 text-rose-200'
                            : exResult && opt.toLowerCase() === blankQuestion.correct.toLowerCase()
                              ? 'border-emerald-700 bg-emerald-950/30 text-emerald-200'
                              : 'border-slate-700 text-slate-100 hover:bg-slate-800'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {exResult && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
                      <div className="space-y-1 flex-1 min-w-0">
                        <p className={`text-xs sm:text-sm font-medium ${exResult.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {exResult.msg}
                        </p>
                        <p className="text-xs text-slate-400">
                          Повне речення: <strong className="text-slate-200">{blankQuestion.fullExampleEn}</strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setExIdx((i) => i + 1);
                          setSelectedOption(null);
                          setExResult(null);
                        }}
                        className="min-h-[40px] rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-900 shrink-0"
                      >
                        Далі →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* EXERCISE 2: MATCH UK <-> EN (MATCHED PAIRS DISAPPEAR FROM BOTH COLUMNS) */}
              {exMode === 'match_pairs' && (
                <div className="mx-auto max-w-4xl rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-100">
                        Знайти відповідник (правильні пари одразу зникають)
                      </h3>
                      <p className="text-xs text-slate-400 tabular-nums">
                        Раунд {safeMatchRound + 1} з {totalMatchRounds} · Залишилось: {remainingEnMatch.length} · Знайдено:{' '}
                        {matchBatch.filter((w) => matchedIds.includes(w.id)).length}/{matchBatch.length}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {totalMatchRounds > 1 && (
                        <>
                          <button
                            onClick={() => {
                              setMatchRound((r) => (r - 1 + totalMatchRounds) % totalMatchRounds);
                              setMatchSelectedEn(null);
                            }}
                            className="min-h-[34px] rounded-lg border border-slate-700 px-3 text-xs text-slate-300 hover:bg-slate-800"
                          >
                            ← Попередній
                          </button>
                          <button
                            onClick={() => {
                              setMatchRound((r) => (r + 1) % totalMatchRounds);
                              setMatchSelectedEn(null);
                            }}
                            className="min-h-[34px] rounded-lg border border-slate-700 px-3 text-xs text-slate-300 hover:bg-slate-800"
                          >
                            Наступний →
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => {
                          setMatchedIds([]);
                          setMatchSelectedEn(null);
                        }}
                        className="min-h-[34px] px-2 text-xs font-semibold text-emerald-400"
                      >
                        Скинути
                      </button>
                    </div>
                  </div>

                  {remainingEnMatch.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        {remainingEnMatch.map((w) => {
                          const isSelected = matchSelectedEn === w.id;
                          return (
                            <button
                              key={w.id}
                              onClick={() => setMatchSelectedEn(w.id)}
                              className={`w-full min-h-[48px] rounded-xl border px-4 py-2 text-left transition-colors ${
                                isSelected
                                  ? 'border-emerald-400 bg-emerald-950/50 text-slate-50'
                                  : 'border-slate-700 text-slate-100 hover:bg-slate-800'
                              }`}
                            >
                              <span className="text-sm font-semibold block break-words">{w.en}</span>
                              {w.ipa && (
                                <span className="font-mono-script text-xs text-emerald-400 block">
                                  {w.ipa}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <div className="space-y-2">
                        {remainingUkMatch.map((w) => {
                          const isErr = matchErrorId === w.id;
                          return (
                            <button
                              key={w.id}
                              onClick={() => handleMatchUkTap(w)}
                              className={`w-full min-h-[48px] rounded-xl border px-4 py-2 text-left text-sm transition-colors break-words ${
                                isErr
                                  ? 'border-rose-500 bg-rose-950/50 text-rose-200'
                                  : 'border-slate-700 text-slate-200 hover:bg-slate-800'
                              }`}
                            >
                              {w.uk}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {matchBatch.every((w) => matchedIds.includes(w.id)) && matchBatch.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                      <p className="text-sm font-semibold text-emerald-400">
                        Усі відповідники в цьому раунді знайдено та прибрано!
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setMatchedIds((prev) => prev.filter((id) => !matchBatch.some((w) => w.id === id)));
                            setMatchSelectedEn(null);
                          }}
                          className="min-h-[38px] rounded-xl border border-slate-700 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                        >
                          Пройти раунд ще раз
                        </button>
                        {safeMatchRound + 1 < totalMatchRounds && (
                          <button
                            onClick={() => {
                              setMatchRound((r) => r + 1);
                              setMatchSelectedEn(null);
                            }}
                            className="min-h-[38px] rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-600"
                          >
                            Перейти до наступної групи слів →
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* EXERCISE 4: REAL SYNONYMS ONLY (NO UKRAINIAN SPOILER UPFRONT, ZERO FAKE FALLBACKS) */}
              {exMode === 'synonyms' && (
                synonymDeck.length === 0 || !currentSynonymEntry ? (
                  <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center space-y-3">
                    <p className="text-sm font-semibold text-slate-100">
                      У цій невеликій вибірці слів немає підтверджених синонімів у словнику чи тезаурусі.
                    </p>
                    <p className="text-xs text-slate-400">
                      Ми прибрали штучні варіанти на кшталт «(equivalent expression)» і показуємо лише справжні синоніми.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setPoolFilter('all');
                        setCategoryFilter('all');
                        setTopicFilter('all');
                        setPracticeCount(0);
                        resetPracticeProgress();
                      }}
                      className="min-h-[40px] rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-600"
                    >
                      Показати всі слова із синонімами
                    </button>
                  </div>
                ) : (
                  <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                      <span>
                        Знайти точний синонім ({(exIdx % synonymDeck.length) + 1} з {synonymDeck.length})
                        {` · Повторень: ${getWordPracticeCount(currentSynonymEntry.word)}×`}
                      </span>
                      <span>
                        {currentSynonymEntry.word.partOfSpeech || currentSynonymEntry.word.frequencyLabel}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-slate-50">
                        Який синонім найточніше відповідає «{currentSynonymEntry.word.en}»?
                      </h3>
                      {currentSynonymEntry.word.ipa && (
                        <p className="mt-1 font-mono-script text-sm text-emerald-400">
                          {currentSynonymEntry.word.ipa}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {currentSynonymEntry.q.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(exResult)}
                          onClick={() =>
                            void handleOptionAnswer(
                              opt,
                              currentSynonymEntry.q.correct,
                              'synonym',
                              currentSynonymEntry.word.id,
                              currentSynonymEntry.q.whyUk,
                              { en: currentSynonymEntry.word.en, uk: currentSynonymEntry.word.uk }
                            )
                          }
                          className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold text-left ${
                            selectedOption === opt
                              ? opt === currentSynonymEntry.q.correct
                                ? 'border-emerald-600 bg-emerald-950/50 text-emerald-200'
                                : 'border-rose-500 bg-rose-950/50 text-rose-200'
                              : exResult && opt === currentSynonymEntry.q.correct
                                ? 'border-emerald-700 bg-emerald-950/30 text-emerald-200'
                                : 'border-slate-700 text-slate-100 hover:bg-slate-800'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {exResult && (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
                        <div className="space-y-1">
                          <p className={`text-xs sm:text-sm font-medium ${exResult.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {exResult.msg}
                          </p>
                          <p className="text-xs text-slate-400">
                            Переклад: <strong className="text-slate-200">{currentSynonymEntry.word.uk}</strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setExIdx((i) => i + 1);
                            setSelectedOption(null);
                            setExResult(null);
                          }}
                          className="min-h-[40px] rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-900 shrink-0"
                        >
                          Наступне слово →
                        </button>
                      </div>
                    )}
                  </div>
                )
              )}

              {/* EXERCISE 5: REAL ANTONYMS ONLY (NO UKRAINIAN SPOILER UPFRONT, ZERO FAKE FALLBACKS) */}
              {exMode === 'antonyms' && (
                antonymDeck.length === 0 || !currentAntonymEntry ? (
                  <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center space-y-3">
                    <p className="text-sm font-semibold text-slate-100">
                      У цій невеликій вибірці слів немає зафіксованих антонімів (для частини іменників чи фраз антонім нетиповий).
                    </p>
                    <p className="text-xs text-slate-400">
                      Штучні заглушки на кшталт «opposite of ...» повністю прибрані.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setPoolFilter('all');
                        setCategoryFilter('all');
                        setTopicFilter('all');
                        setPracticeCount(0);
                        resetPracticeProgress();
                      }}
                      className="min-h-[40px] rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-600"
                    >
                      Показати всі слова з антонімами
                    </button>
                  </div>
                ) : (
                  <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                      <span>
                        Знайти антонім ({(exIdx % antonymDeck.length) + 1} з {antonymDeck.length})
                        {` · Повторень: ${getWordPracticeCount(currentAntonymEntry.word)}×`}
                      </span>
                      <span>
                        {currentAntonymEntry.word.partOfSpeech || currentAntonymEntry.word.frequencyLabel}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-slate-50">
                        Який вираз є антонімом до «{currentAntonymEntry.word.en}»?
                      </h3>
                      {currentAntonymEntry.word.ipa && (
                        <p className="mt-1 font-mono-script text-sm text-emerald-400">
                          {currentAntonymEntry.word.ipa}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {currentAntonymEntry.q.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(exResult)}
                          onClick={() =>
                            void handleOptionAnswer(
                              opt,
                              currentAntonymEntry.q.correct,
                              'antonym',
                              currentAntonymEntry.word.id,
                              currentAntonymEntry.q.whyUk,
                              { en: currentAntonymEntry.word.en, uk: currentAntonymEntry.word.uk }
                            )
                          }
                          className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold text-left ${
                            selectedOption === opt
                              ? opt === currentAntonymEntry.q.correct
                                ? 'border-emerald-600 bg-emerald-950/50 text-emerald-200'
                                : 'border-rose-500 bg-rose-950/50 text-rose-200'
                              : exResult && opt === currentAntonymEntry.q.correct
                                ? 'border-emerald-700 bg-emerald-950/30 text-emerald-200'
                                : 'border-slate-700 text-slate-100 hover:bg-slate-800'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {exResult && (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
                        <div className="space-y-1">
                          <p className={`text-xs sm:text-sm font-medium ${exResult.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {exResult.msg}
                          </p>
                          <p className="text-xs text-slate-400">
                            Переклад: <strong className="text-slate-200">{currentAntonymEntry.word.uk}</strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setExIdx((i) => i + 1);
                            setSelectedOption(null);
                            setExResult(null);
                          }}
                          className="min-h-[40px] rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-900 shrink-0"
                        >
                          Наступне слово →
                        </button>
                      </div>
                    )}
                  </div>
                )
              )}

              {/* EXERCISE 6: COLLOCATIONS & PREPOSITIONAL PRECISION (NO UPFRONT SPOILER!) */}
              {exMode === 'collocations_build' && currentDrillWord && collocationQuestion && (
                <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                    <span>
                      Колокації й прийменники ({(exIdx % practiceWords.length) + 1} з {practiceWords.length})
                      {` · Повторень: ${getWordPracticeCount(currentDrillWord)}×`}
                    </span>
                    <span>{currentDrillWord.frequencyLabel}</span>
                  </div>
                  <p className="text-lg font-semibold leading-relaxed text-slate-50">
                    {collocationQuestion.sentenceWithBlank}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {collocationQuestion.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(exResult)}
                        onClick={() =>
                          void handleOptionAnswer(
                            opt,
                            collocationQuestion.correct,
                            'collocations_build',
                            collocationQuestion.wordId,
                            collocationQuestion.explanationUk,
                            { en: collocationQuestion.targetEn, uk: collocationQuestion.targetUk }
                          )
                        }
                        className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold text-left transition-colors ${
                          selectedOption === opt
                            ? opt.toLowerCase() === collocationQuestion.correct.toLowerCase()
                              ? 'border-emerald-600 bg-emerald-950/50 text-emerald-200'
                              : 'border-rose-500 bg-rose-950/50 text-rose-200'
                            : exResult && opt.toLowerCase() === collocationQuestion.correct.toLowerCase()
                              ? 'border-emerald-700 bg-emerald-950/30 text-emerald-200'
                              : 'border-slate-700 text-slate-100 hover:bg-slate-800'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {exResult && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
                      <div className="space-y-1 flex-1 min-w-0">
                        <p className={`text-xs sm:text-sm font-medium ${exResult.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {exResult.msg}
                        </p>
                        <p className="text-xs text-slate-400">
                          Повне речення: <strong className="text-slate-200">{collocationQuestion.fullSentenceEn}</strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setExIdx((i) => i + 1);
                          setSelectedOption(null);
                          setExResult(null);
                        }}
                        className="min-h-[40px] rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-900 shrink-0"
                      >
                        Наступне слово →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* EXERCISE 7: AUDIO-FIRST DICTATION & SPELLING (TRANSLATION HIDDEN BY DEFAULT!) */}
              {exMode === 'spelling_audio' && currentDrillWord && (
                <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                    <span>
                      Аудіо-диктант і правопис ({(exIdx % practiceWords.length) + 1} з {practiceWords.length})
                    </span>
                    <span>
                      {currentDrillWord.partOfSpeech ? `${currentDrillWord.partOfSpeech} · ` : ''}
                      {currentDrillWord.frequencyLabel}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <div>
                      <p className="text-xs text-slate-400">Прослухай вимову та запиши без орфографічних помилок:</p>
                      {showDictationTranslation || exResult ? (
                        <p className="mt-1 text-base font-bold text-slate-50">{currentDrillWord.uk}</p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowDictationTranslation(true)}
                          className="mt-1 text-xs font-semibold text-emerald-400 hover:underline"
                        >
                          Показати переклад як підказку
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        speakEnglishWord(
                          currentDrillWord.en,
                          dashboard.user.accent,
                          currentDrillWord.audioUrl
                        )
                      }
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-900 hover:bg-slate-200"
                    >
                      <Volume2 className="h-4 w-4" />
                      Прослухати вимову
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setShowSpellingHint((v) => !v)}
                      className="text-emerald-400 hover:underline"
                    >
                      {showSpellingHint ? 'Сховати IPA' : 'Підказка (IPA-транскрипція і довжина)'}
                    </button>
                    {showSpellingHint && (
                      <span className="font-mono-script text-slate-300">
                        {currentDrillWord.ipa || 'IPA не вказано'} · {currentDrillWord.en.length} симв.
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={typedAnswer}
                      onChange={(e) => setTypedAnswer(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !exResult) {
                          e.preventDefault();
                          void handleTypedSubmit('spelling_audio');
                        }
                      }}
                      placeholder="Напиши почуте слово / фразу без помилок..."
                      className="flex-1 min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => void handleTypedSubmit('spelling_audio')}
                      className="min-h-[44px] rounded-xl bg-emerald-700 px-5 text-xs font-semibold text-white hover:bg-emerald-600 whitespace-nowrap"
                    >
                      Перевірити правопис
                    </button>
                  </div>

                  {exResult && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                      <p className={`text-sm font-medium ${exResult.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {exResult.msg}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setExIdx((i) => i + 1);
                          setTypedAnswer('');
                          setShowSpellingHint(false);
                          setShowDictationTranslation(false);
                          setExResult(null);
                        }}
                        className="min-h-[40px] rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-900 shrink-0"
                      >
                        Наступне слово →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* EXERCISE 8: ERROR SPOTTING & NATURAL C1 CORRECTION (ZERO SPOILER UPFRONT!) */}
              {exMode === 'error_spot' && currentErrorSpotQ && (
                <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                    <span>
                      Знайди й виправ помилку ({(exIdx % errorSpotQuestions.length) + 1} з {errorSpotQuestions.length})
                    </span>
                    <span>{currentErrorSpotQ.categoryLabel}</span>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400 mb-1">
                      Уважно прочитай речення й обери точне виправлення:
                    </p>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-50 leading-snug">
                      {currentErrorSpotQ.sentencePromptEn}
                    </h3>
                  </div>

                  <div className="space-y-2.5">
                    {currentErrorSpotQ.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(exResult)}
                        onClick={() =>
                          void handleOptionAnswer(
                            opt,
                            currentErrorSpotQ.correct,
                            'error_spot',
                            currentErrorSpotQ.wordId,
                            currentErrorSpotQ.explanationUk,
                            { en: currentErrorSpotQ.targetEn, uk: currentErrorSpotQ.ruleUk }
                          )
                        }
                        className={`w-full min-h-[46px] rounded-xl border px-4 py-2.5 text-sm font-medium text-left transition-colors ${
                          selectedOption === opt
                            ? opt === currentErrorSpotQ.correct
                              ? 'border-emerald-600 bg-emerald-950/50 text-emerald-200'
                              : 'border-rose-500 bg-rose-950/50 text-rose-200'
                            : exResult && opt === currentErrorSpotQ.correct
                              ? 'border-emerald-700 bg-emerald-950/30 text-emerald-200'
                              : 'border-slate-700 text-slate-100 hover:bg-slate-800'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {exResult && (
                    <div className="space-y-3 pt-2 border-t border-slate-800">
                      <p className={`text-xs sm:text-sm font-medium ${exResult.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {exResult.msg}
                      </p>
                      <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 text-xs space-y-1">
                        <p className="text-rose-300">
                          Слабке місце: <span className="line-through">{currentErrorSpotQ.flawedHighlight}</span>
                        </p>
                        <p className="text-emerald-300 font-semibold">Правило: {currentErrorSpotQ.ruleUk}</p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void handleSaveCommonMistakeToLog({
                              sentenceWithGapEn: currentErrorSpotQ.sentencePromptEn,
                              wrongSampleEn: currentErrorSpotQ.flawedHighlight,
                              correctOption: currentErrorSpotQ.correct,
                              explanationUk: currentErrorSpotQ.explanationUk,
                              ruleUk: currentErrorSpotQ.ruleUk,
                            })
                          }
                          className="min-h-[36px] rounded-xl border border-slate-700 px-3 text-xs font-medium text-slate-300 hover:bg-slate-800"
                        >
                          + Додати у «Мої помилки»
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setExIdx((i) => i + 1);
                            setSelectedOption(null);
                            setExResult(null);
                            setMistakeSavedNotice(null);
                          }}
                          className="min-h-[40px] rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-900 shrink-0"
                        >
                          Далі →
                        </button>
                      </div>
                      {mistakeSavedNotice && (
                        <p className="text-xs font-medium text-emerald-400">{mistakeSavedNotice}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* EXERCISE 9: COMMON MISTAKES & HIGH-FREQUENCY TRAPS (HIDE RULE TITLE & WRONG SAMPLE BEFORE ANSWER!) */}
              {exMode === 'common_mistakes_drill' && currentCommonMistakeQ && (
                <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
                  <div className="flex flex-wrap gap-1.5 pb-2 border-b border-slate-800">
                    {(
                      ['Усі', 'Прийменники', 'Дієслова', 'Граматика', 'Лексика й фальшиві друзі'] as CommonMistakeCategory[]
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setMistakeCatFilter(cat);
                          setExIdx(0);
                          setSelectedOption(null);
                          setExResult(null);
                          setMistakeSavedNotice(null);
                        }}
                        className={`min-h-[32px] rounded-lg px-2.5 text-xs font-medium whitespace-nowrap ${
                          mistakeCatFilter === cat
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                    <span>
                      {currentCommonMistakeQ.category} · {(exIdx % filteredCommonMistakes.length) + 1} з{' '}
                      {filteredCommonMistakes.length}
                    </span>
                    <span>Без підказки до відповіді</span>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm text-slate-300">{currentCommonMistakeQ.promptUk}</p>
                    <p className="text-lg font-bold text-slate-50 leading-snug">
                      {currentCommonMistakeQ.sentenceWithGapEn}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {currentCommonMistakeQ.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(exResult)}
                        onClick={() =>
                          void handleOptionAnswer(
                            opt,
                            currentCommonMistakeQ.correctOption,
                            'common_mistakes_drill',
                            currentCommonMistakeQ.wordId,
                            `${currentCommonMistakeQ.explanationUk} (${currentCommonMistakeQ.ruleUk})`,
                            { en: currentCommonMistakeQ.correctOption, uk: currentCommonMistakeQ.titleUk }
                          )
                        }
                        className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold text-left transition-colors ${
                          selectedOption === opt
                            ? opt === currentCommonMistakeQ.correctOption
                              ? 'border-emerald-600 bg-emerald-950/50 text-emerald-200'
                              : 'border-rose-500 bg-rose-950/50 text-rose-200'
                            : exResult && opt === currentCommonMistakeQ.correctOption
                              ? 'border-emerald-700 bg-emerald-950/30 text-emerald-200'
                              : 'border-slate-700 text-slate-100 hover:bg-slate-800'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {exResult && (
                    <div className="space-y-3 pt-2 border-t border-slate-800">
                      <p className={`text-xs sm:text-sm font-medium ${exResult.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {exResult.msg}
                      </p>
                      <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 text-xs space-y-1">
                        <p className="font-semibold text-amber-300">{currentCommonMistakeQ.titleUk}</p>
                        <p className="text-rose-300">
                          Типова хиба: <span className="line-through">{currentCommonMistakeQ.wrongSampleEn}</span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => void handleSaveCommonMistakeToLog(currentCommonMistakeQ)}
                          className="min-h-[36px] rounded-xl border border-slate-700 px-3 text-xs font-medium text-slate-300 hover:bg-slate-800"
                        >
                          + Додати у «Мої помилки»
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setExIdx((i) => i + 1);
                            setSelectedOption(null);
                            setExResult(null);
                            setMistakeSavedNotice(null);
                          }}
                          className="min-h-[40px] rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-900"
                        >
                          Наступна пастка →
                        </button>
                      </div>
                      {mistakeSavedNotice && (
                        <p className="text-xs font-medium text-emerald-400">{mistakeSavedNotice}</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: TRANSLATION OF TEXT + INTERROGATIVE SENTENCES */}
      {tab === 'translation' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-100">
                  1. Текст українською з твоїх слів і правил репетитора
                </h2>
                <p className="text-xs text-slate-400">
                  Вбудовує твої слова й правила з фідбеку у складні речення з міксом часів, артиклями та прийменниками.
                </p>
              </div>
              <div className="flex rounded-xl bg-slate-800 p-1">
                {[
                  { id: 'uk_to_en', label: 'Українська → Англійська' },
                  { id: 'en_to_uk', label: 'Англійська → Українська' },
                ].map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setTransDirection(d.id as 'uk_to_en' | 'en_to_uk')}
                    className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold ${
                      transDirection === d.id
                        ? 'bg-slate-900 text-slate-100'
                        : 'text-slate-400'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                value={transTopic}
                onChange={(e) => setTransTopic(e.target.value)}
                placeholder="Тема тексту..."
                className="flex-1 min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100"
              />
              <button
                onClick={handleGeneratePassage}
                disabled={passageGenerating}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500 px-4 text-xs font-semibold text-emerald-400 hover:bg-emerald-950/30 whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {passageGenerating ? 'Генерую...' : 'Згенерувати текст з моїх слів і правил'}
              </button>
            </div>

            {(showPassageIdeal || Boolean(transResult)) && passageMeta && passageMeta.usedWords.length > 0 && (
              <div className="rounded-xl bg-slate-950/60 px-4 py-2.5 text-xs text-slate-300">
                Вжиті слова й вирази зі словника:{' '}
                <strong className="text-slate-100">{passageMeta.usedWords.join(' · ')}</strong>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <textarea
                rows={5}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Натисни «Згенерувати текст з моїх слів і правил» або встав свій текст..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-sm text-slate-100"
              />
              <textarea
                rows={5}
                value={userTranslation}
                onChange={(e) => setUserTranslation(e.target.value)}
                placeholder="Напиши свій переклад тут, і ми одразу підкажемо, що не так і чому..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-sm text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => handleCheckTranslation()}
                disabled={transChecking}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {transChecking ? 'Перевірка...' : 'Перевірити переклад'}
              </button>

              {passageMeta?.idealEn && (
                <button
                  onClick={() => setShowPassageIdeal(!showPassageIdeal)}
                  className="min-h-[44px] rounded-xl border border-slate-700 px-4 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  {showPassageIdeal ? 'Сховати еталонний переклад' : 'Показати еталонний переклад'}
                </button>
              )}
            </div>

            {showPassageIdeal && passageMeta?.idealEn && (
              <div className="rounded-xl border border-emerald-900 bg-emerald-950/30 p-4 space-y-1.5">
                <p className="text-xs font-bold text-emerald-300">Еталонний переклад:</p>
                <p className="text-sm font-medium text-slate-100">{passageMeta.idealEn}</p>
                {passageMeta.notesUk && (
                  <p className="text-xs text-slate-400">{passageMeta.notesUk}</p>
                )}
              </div>
            )}

            {transResult && (
              <div className="space-y-4 pt-3 border-t border-slate-800">
                <p className="text-sm font-medium text-slate-200">{transResult.overallSummaryUk}</p>
                <div className="space-y-3">
                  {transResult.sentences.map((s, i) => {
                    const statusColor =
                      s.status === 'green'
                        ? 'border-emerald-900 bg-emerald-950/20'
                        : s.status === 'blue'
                          ? 'border-sky-900 bg-sky-950/20'
                          : s.status === 'yellow'
                            ? 'border-amber-900 bg-amber-950/20'
                            : 'border-rose-900 bg-rose-950/20';

                    return (
                      <div key={i} className={`rounded-xl border p-4 space-y-2 ${statusColor}`}>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-100">
                            Твій варіант: {s.original}
                          </p>
                          {s.status === 'green' ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                          ) : s.status === 'red' ? (
                            <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                          ) : (
                            <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
                          )}
                        </div>
                        <p className="text-sm font-semibold text-emerald-300">
                          Правильний переклад: {s.correction}
                        </p>
                        <p className="text-xs text-slate-300">
                          <strong>Що не так і чому:</strong> {s.explanation_uk} · <em>Правило: {s.rule}</em>
                        </p>
                        <button
                          onClick={() => setDisagreeOpenIdx(disagreeOpenIdx === i ? null : i)}
                          className="text-xs font-medium text-slate-400 underline"
                        >
                          Я не згодна
                        </button>
                        {disagreeOpenIdx === i && (
                          <div className="flex gap-2 pt-1">
                            <input
                              value={disagreeReason}
                              onChange={(e) => setDisagreeReason(e.target.value)}
                              placeholder="Поясни, чому твій варіант підходить..."
                              className="flex-1 min-h-[38px] rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs text-slate-100"
                            />
                            <button
                              onClick={() => handleCheckTranslation(disagreeReason)}
                              className="min-h-[38px] rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-900"
                            >
                              Переглянути
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* PART B: Ukrainian Interrogative Sentences Drill */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <HelpCircle className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <h2 className="text-base font-bold text-slate-100">
                    2. Питальні речення українською → переклад на англійську
                  </h2>
                  <p className="text-xs text-slate-400">
                    Складні, непрямі, заперечні питання з урахуванням слів і правил з фідбеку репетитора.
                  </p>
                </div>
              </div>
              <button
                onClick={handleGenerateQuestions}
                disabled={questionLoading}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-500 px-3.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-950/30"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${questionLoading ? 'animate-spin' : ''}`} />
                {questionLoading ? 'Оновлюю...' : 'Нові 6 питань'}
              </button>
            </div>

            {questionItems.length === 0 ? (
              <p className="text-sm text-slate-400">Завантаження питальних вправ...</p>
            ) : (
              <div className="space-y-4">
                {questionItems.map((q, idx) => {
                  const res = questionResults[q.id];
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-800 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-emerald-400">
                          Питання {idx + 1} · {q.grammarFocusUk}
                        </span>
                      </div>

                      <p className="text-sm sm:text-base font-semibold text-slate-100">
                        {q.promptUk}
                      </p>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          value={questionAnswers[q.id] || ''}
                          onChange={(e) =>
                            setQuestionAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          placeholder="Напиши переклад цього питання англійською..."
                          className="flex-1 min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100"
                        />
                        <button
                          onClick={() => handleCheckSingleQuestion(q)}
                          disabled={questionCheckingId === q.id}
                          className="min-h-[44px] rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-900 hover:bg-slate-200 whitespace-nowrap"
                        >
                          {questionCheckingId === q.id ? 'Перевіряю...' : 'Перевірити'}
                        </button>
                      </div>

                      {res && (
                        <div
                          className={`rounded-xl border p-3.5 space-y-1.5 text-xs ${
                            res.isCorrect
                              ? 'border-emerald-900 bg-emerald-950/30 text-emerald-100'
                              : 'border-rose-900 bg-rose-950/30 text-rose-100'
                          }`}
                        >
                          <p className="font-bold">
                            {res.isCorrect ? '✓ Правильно!' : '✗ Є помилка або кращий варіант'}
                          </p>
                          <p>
                            <strong>Правильний переклад:</strong> {res.correctedEn}
                          </p>
                          {q.hintWords.length > 0 && (
                            <p className="text-slate-300">
                              <strong>Вжиті слова зі словника:</strong> {q.hintWords.join(', ')}
                            </p>
                          )}
                          <p>
                            <strong>Чому саме так / що не так:</strong> {res.explanationUk}
                          </p>
                          <p className="text-[11px] opacity-80">Правило: {res.ruleUk}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: PHRASES & EXPRESSIONS DRILLS (FULL PHRASES + IPA ONLY) */}
      {tab === 'phrases' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <MessageSquareQuote className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <h2 className="text-base font-bold text-slate-100">
                  Вправи на вивчення фраз і виразів
                </h2>
                <p className="text-xs text-slate-400">
                  Повні фрази й вирази зі словника та фідбеку з англійською IPA-транскрипцією й перевіркою твого речення.
                </p>
              </div>
            </div>
            <button
              onClick={handleGeneratePhrases}
              disabled={phraseLoading}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-500 px-3.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-950/30"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${phraseLoading ? 'animate-spin' : ''}`} />
              {phraseLoading ? 'Генерую...' : 'Оновити набір фраз'}
            </button>
          </div>

          {phraseItems.length === 0 ? (
            <p className="text-sm text-slate-400">Завантаження фраз і вправ...</p>
          ) : (
            <div className="space-y-4">
              {phraseItems.map((p) => {
                const res = phraseResults[p.id];
                return (
                  <div
                    key={p.id}
                    className="rounded-xl border border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="text-lg font-bold text-slate-50 leading-snug break-words">
                          {p.phraseEn}
                        </h3>
                        {p.ipa && (
                          <p className="font-mono-script text-xs text-emerald-400">{p.ipa}</p>
                        )}
                        <p className="mt-1 text-sm font-medium text-slate-200">{p.meaningUk}</p>
                        <p className="text-xs text-slate-400">
                          {p.situationUk} · {p.usageNoteUk}
                        </p>
                      </div>

                      {!p.fromUserDictionary && (
                        <button
                          onClick={() =>
                            handleManualAddWord({
                              en: p.phraseEn,
                              uk: p.meaningUk,
                              ipa: p.ipa,
                              partOfSpeech: 'сталий вираз',
                              sourceLabel: 'Вправа на фрази',
                            })
                          }
                          className="min-h-[36px] shrink-0 rounded-xl border border-emerald-500 px-3 text-xs font-semibold text-emerald-400 hover:bg-emerald-950/30"
                        >
                          + В мій словник
                        </button>
                      )}
                    </div>

                    <div className="rounded-xl bg-slate-950/60 p-3.5">
                      <p className="text-xs font-semibold text-slate-400 mb-1">
                        Переклади англійською, використавши цю фразу:
                      </p>
                      <p className="text-sm font-medium text-slate-100">{p.promptUk}</p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        value={phraseAnswers[p.id] || ''}
                        onChange={(e) =>
                          setPhraseAnswers((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        placeholder={`Введи речення з "${p.phraseEn}"...`}
                        className="flex-1 min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100"
                      />
                      <button
                        onClick={() => handleCheckSinglePhrase(p)}
                        disabled={phraseCheckingId === p.id}
                        className="min-h-[44px] rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-900 hover:bg-slate-200 whitespace-nowrap"
                      >
                        {phraseCheckingId === p.id ? 'Перевіряю...' : 'Перевірити'}
                      </button>
                    </div>

                    {res && (
                      <div
                        className={`rounded-xl border p-3.5 space-y-1.5 text-xs ${
                          res.isCorrect
                            ? 'border-emerald-900 bg-emerald-950/30 text-emerald-100'
                            : 'border-rose-900 bg-rose-950/30 text-rose-100'
                        }`}
                      >
                        <p className="font-bold">
                          {res.isCorrect ? '✓ Влучно й природно!' : '✗ Потрібна корекція'}
                        </p>
                        <p>
                          <strong>Правильний варіант:</strong> {res.correctedEn}
                        </p>
                        <p>
                          <strong>Чому так:</strong> {res.explanationUk}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: TUTOR FEEDBACK ANALYZER (.MD UPLOAD + TEXT) */}
      {tab === 'tutor_feedback' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSubmitTutorFeedback}
            className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-emerald-400" />
              <h2 className="text-base font-bold text-slate-100">Фідбек від репетитора</h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Завантаж файл <strong>.md / .txt</strong> (фідбек репетитора або список слів/виразів) чи встав текст сюди. Система додає слова з <em>Words to learn</em>, правильні варіанти <em>Better</em> із <em>Words used incorrectly</em>, правила для повторення та ідеї для нових вправ (дублікати ігноруються).
            </p>

            {/* File upload for .md / .txt tutor feedback */}
            <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-3.5 space-y-2">
              <label className="flex cursor-pointer items-center justify-between gap-3 text-xs font-medium text-slate-200">
                <span className="inline-flex items-center gap-2">
                  <FileUp className="h-4 w-4 text-emerald-400 shrink-0" />
                  {uploadedFileName
                    ? `Завантажено: ${uploadedFileName}`
                    : 'Завантажити файл фідбеку або слів (.md або .txt)'}
                </span>
                <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-emerald-400">
                  Обрати файл
                </span>
                <input
                  type="file"
                  accept=".md,.txt,text/markdown,text/plain"
                  onChange={handleTutorFileSelect}
                  className="sr-only"
                />
              </label>
              {uploadedFileName && (
                <button
                  type="button"
                  disabled={tutorAnalyzing}
                  onClick={() => submitTutorFeedbackText(tutorInput, uploadedFileName || undefined)}
                  className="w-full min-h-[38px] rounded-lg bg-emerald-700/80 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Одразу проаналізувати завантажений файл
                </button>
              )}
            </div>

            <textarea
              rows={9}
              value={tutorInput}
              onChange={(e) => setTutorInput(e.target.value)}
              placeholder="Або встав текст фідбеку / списку слів (Recommendations, Words to learn, Words used incorrectly, Word bank)..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-sm text-slate-100"
            />
            {tutorError && <p className="text-xs text-rose-400">{tutorError}</p>}
            {tutorSubmitNotice && (
              <p className="rounded-xl border border-emerald-900 bg-emerald-950/50 px-3.5 py-2.5 text-xs font-semibold text-emerald-300">
                {tutorSubmitNotice}
              </p>
            )}
            <button
              type="submit"
              disabled={tutorAnalyzing}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {tutorAnalyzing
                ? 'Аналізую та розподіляю в ігри...'
                : 'Проаналізувати файл і взяти слова'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {proposalsList.length > 0 && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Правила та ідеї, що ще варто створити ({proposalsList.filter((p) => p.status === 'pending').length} активних)
                  </p>
                </div>
                <ul className="space-y-2">
                  {proposalsList.slice(0, 12).map((p) => (
                    <li
                      key={p.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => void handleToggleProposal(p)}
                        className="flex-1 text-left space-y-0.5"
                      >
                        <p
                          className={`font-semibold ${
                            p.status === 'done'
                              ? 'line-through text-slate-500'
                              : 'text-slate-100'
                          }`}
                        >
                          {p.status === 'done' ? '✓ ' : '• '}
                          {p.title}
                        </p>
                        {p.details && (
                          <p className="text-[11px] text-slate-400">{p.details}</p>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProposal(p.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 shrink-0"
                        aria-label="Видалити ідею"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tutorHistory.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
                Поки немає збереженого фідбеку. Завантаж .md / .txt файл або встав текст ліворуч.
              </div>
            ) : (
              tutorHistory.map((fb) => {
                const foundCnt = fb.foundCount ?? fb.wordsToAddJson?.length ?? 0;
                const processedCnt = fb.processedCount ?? fb.wordsToAddJson?.length ?? 0;
                const skippedCnt = fb.skippedPreviousCount ?? 0;

                return (
                  <article
                    key={fb.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-400 tabular-nums">
                          {fb.date} · завантажено на сайті
                        </p>
                        <h3 className="mt-1 text-base font-bold text-slate-100">
                          Наступний урок: {fb.nextLessonTopicUk}
                        </h3>
                      </div>
                      <button
                        onClick={() => handleDeleteTutorFeedback(fb.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-400"
                        aria-label="Видалити фідбек"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="text-sm text-slate-300 leading-relaxed">{fb.summaryUk}</p>

                    {fb.rulesJson && fb.rulesJson.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-slate-200">
                          Нові правила за стилем репетитора ({fb.rulesJson.length}):
                        </p>
                        <div className="space-y-2">
                          {fb.rulesJson.map((rule, rIdx) => (
                            <div
                              key={rIdx}
                              className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-1"
                            >
                              <p className="font-bold text-slate-100">
                                {rIdx + 1}. {rule.titleUk}
                              </p>
                              {rule.wrongEn && rule.wrongEn !== '—' && (
                                <p>
                                  <span className="text-rose-300">✗ {rule.wrongEn}</span> →{' '}
                                  <span className="font-semibold text-emerald-400">
                                    ✓ {rule.betterEn}
                                  </span>
                                </p>
                              )}
                              {rule.ruleUk && <p className="text-slate-300">{rule.ruleUk}</p>}
                              {rule.drillEn && (
                                <p className="text-slate-200">
                                  <strong>Drill:</strong> {rule.drillEn}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {fb.recommendationsJson && fb.recommendationsJson.length > 0 && (
                      <div className="rounded-xl bg-slate-950/60 p-3.5 space-y-1">
                        <p className="text-xs font-bold text-slate-200">Рекомендації репетитора:</p>
                        <ul className="list-disc pl-4 text-xs text-slate-300 space-y-1">
                          {fb.recommendationsJson.map((r, idx) => (
                            <li key={idx}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {fb.wordsToAddJson && fb.wordsToAddJson.length > 0 && (
                      <div className="rounded-xl border border-emerald-900 bg-emerald-950/20 p-3.5 text-xs space-y-1.5">
                        <p className="font-semibold text-emerald-300">
                          Опрацьовані слова й вирази з цього фідбеку ({fb.wordsToAddJson.length}):
                        </p>
                        <ul className="space-y-1.5 text-slate-300">
                          {fb.wordsToAddJson.map((w, idx) => (
                            <li key={idx}>
                              <strong className="text-slate-100">{w.en}</strong>
                              {w.ipa ? (
                                <span className="ml-1.5 font-mono-script text-emerald-400">
                                  {w.ipa}
                                </span>
                              ) : null}{' '}
                              — {w.uk}
                              {w.exampleEn && (
                                <span className="block text-[11px] text-slate-400 italic">
                                  Приклад: {w.exampleEn}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="rounded-xl bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-slate-200 tabular-nums">
                      Знайдено у фідбеку: {foundCnt} · Опрацьовано: {processedCnt}
                      {skippedCnt > 0 ? ` · Пропущено вже відомих із попередніх: ${skippedCnt}` : ''}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 6: WEEKLY B2 -> C1 TOPIC */}
      {tab === 'weekly' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-2 max-h-[650px] overflow-y-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1 pb-1">
              Програма на 12 тижнів (1 тема = 1 тиждень)
            </p>
            {WEEKLY_B2_C1_LESSONS.map((w) => {
              const done = lessonsList.find((x) => x.orderNum === w.orderNum)?.completed;
              const isSelected = selectedWeekOrder === w.orderNum;
              return (
                <button
                  key={w.orderNum}
                  onClick={() => {
                    setSelectedWeekOrder(w.orderNum);
                    setDrillAnswers({});
                    setWeekFeedback(null);
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-950/30'
                      : 'border-slate-800 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-emerald-400">
                      Тиждень {w.orderNum} · {w.level}
                    </span>
                    {done && <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />}
                  </div>
                  <p className="mt-1 text-xs font-semibold text-slate-100 leading-snug">
                    {w.grammarTopicUk}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 space-y-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-5">
              <div>
                <p className="text-xs font-semibold text-emerald-400">
                  {weeklyMeta.level} · Тема тижня {weeklyMeta.orderNum}
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-50">{weeklyMeta.topicUk}</h2>
                <p className="mt-1 text-sm font-medium text-slate-300">
                  {weeklyMeta.grammarTopicUk}
                </p>
              </div>

              <div className="rounded-xl bg-slate-950/70 p-4 text-sm leading-relaxed text-slate-200">
                {weeklyMeta.grammarExplanationUk}
              </div>

              {/* Automatic Weekly Rules Generator from Latest .md Tutor Feedback */}
              {(() => {
                const weeklyPlan = buildWeeklyPlanFromFeedback(latestFeedback, tutorHistory);
                return (
                  <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/20 p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-emerald-300">
                          Автоматичний генератор правил тижня з останнього .md-фідбеку репетитора
                        </p>
                        {weeklyPlan ? (
                          <p className="text-[11px] text-slate-400">
                            Згенеровано за фідбеком ({weeklyPlan.date}): {weeklyPlan.topicUk} · правил: {weeklyPlan.rules.length} · авто-вправ: {weeklyPlan.generatedExercises.length}
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-400">
                            Завантаж .md-файл фідбеку — тижневі правила та вправи створяться автоматично.
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="min-h-[34px] inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-600/70 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/50 whitespace-nowrap">
                          <FileUp className="h-3.5 w-3.5" />
                          Завантажити .md
                          <input
                            type="file"
                            accept=".md,.txt,text/markdown,text/plain"
                            onChange={handleWeeklyMdUpload}
                            className="sr-only"
                          />
                        </label>
                        {!weeklyPlan && (
                          <button
                            onClick={handleImportBuiltinLatestMd}
                            disabled={importingBuiltinMd}
                            className="min-h-[34px] rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-60 whitespace-nowrap"
                          >
                            {importingBuiltinMd ? 'Генерація...' : 'Згенерувати з Nov 30 .md'}
                          </button>
                        )}
                        <button
                          onClick={() => setTab('grammar')}
                          className="text-xs font-semibold text-emerald-400 hover:underline whitespace-nowrap"
                        >
                          5 тренажерів граматики →
                        </button>
                      </div>
                    </div>

                    {weeklyPlan && weeklyPlan.rules.length > 0 && (
                      <div className="space-y-2">
                        {weeklyPlan.rules.slice(0, 6).map((tr, rIdx) => (
                          <div
                            key={rIdx}
                            className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs space-y-1"
                          >
                            <p className="font-bold text-slate-100">{tr.titleUk}</p>
                            {tr.wrongEn && tr.wrongEn !== '—' && (
                              <p>
                                <span className="text-rose-300">✗ {tr.wrongEn}</span> →{' '}
                                <span className="font-semibold text-emerald-300">✓ {tr.betterEn}</span>
                              </p>
                            )}
                            {tr.ruleUk && <p className="text-slate-300">{tr.ruleUk}</p>}
                            {tr.drillEn && (
                              <p className="text-slate-400">
                                <strong className="text-slate-200">Drill:</strong> {tr.drillEn}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {weeklyPlan && weeklyPlan.generatedExercises.length > 0 && (
                      <div className="space-y-2.5 pt-2 border-t border-emerald-900/50">
                        <p className="text-xs font-bold text-emerald-200">
                          Автоматично згенеровані тижневі вправи з останнього .md ({weeklyPlan.generatedExercises.length}):
                        </p>
                        {weeklyPlan.generatedExercises.map((gx, gIdx) => {
                          if (gx.type === 'mcq' && gx.options) {
                            const picked = weeklyMcqPicked[gx.id];
                            const ok = picked === gx.correctAnswer;
                            return (
                              <div
                                key={gx.id}
                                className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2 text-xs"
                              >
                                <p className="text-[11px] font-semibold text-emerald-400">
                                  {gIdx + 1}. {gx.titleUk}
                                </p>
                                <p className="text-slate-300">{gx.promptUk}</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                  {gx.options.map((opt) => {
                                    const selected = picked === opt;
                                    const cls = !picked
                                      ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                                      : opt === gx.correctAnswer
                                        ? 'border-emerald-600 bg-emerald-950/50 text-emerald-200'
                                        : selected
                                          ? 'border-rose-500 bg-rose-950/50 text-rose-200'
                                          : 'border-slate-800 opacity-60';
                                    return (
                                      <button
                                        key={opt}
                                        onClick={() => setWeeklyMcqPicked((p) => ({ ...p, [gx.id]: opt }))}
                                        className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-left font-semibold ${cls}`}
                                      >
                                        {opt}
                                      </button>
                                    );
                                  })}
                                </div>
                                {picked && (
                                  <p className={ok ? 'text-emerald-400' : 'text-rose-300'}>
                                    {ok ? '✓ Правильно! ' : `✗ Еталон: ${gx.correctAnswer}. `}
                                    {gx.explanationUk}
                                  </p>
                                )}
                              </div>
                            );
                          }

                          const fixRes = weeklyFixChecked[gx.id];
                          return (
                            <div
                              key={gx.id}
                              className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2 text-xs"
                            >
                              <p className="text-[11px] font-semibold text-emerald-400">
                                {gIdx + 1}. {gx.titleUk}
                              </p>
                              <p className="text-slate-400">{gx.promptUk}</p>
                              <p className="text-sm font-semibold text-amber-200">{gx.questionEn}</p>
                              <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                  value={weeklyFixInputs[gx.id] || ''}
                                  onChange={(e) =>
                                    setWeeklyFixInputs((p) => ({ ...p, [gx.id]: e.target.value }))
                                  }
                                  placeholder="Введи виправлений варіант англійською..."
                                  className="flex-1 min-h-[38px] rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                                />
                                <button
                                  onClick={() => {
                                    const val = (weeklyFixInputs[gx.id] || '')
                                      .trim()
                                      .toLowerCase()
                                      .replace(/’/g, "'")
                                      .replace(/[.?!]+$/, '')
                                      .replace(/\s+/g, ' ');
                                    if (!val) return;
                                    const valid = [
                                      gx.correctAnswer,
                                      ...(gx.acceptedAnswers || []),
                                    ].map((x) =>
                                      x
                                        .trim()
                                        .toLowerCase()
                                        .replace(/’/g, "'")
                                        .replace(/[.?!]+$/, '')
                                        .replace(/\s+/g, ' ')
                                    );
                                    setWeeklyFixChecked((p) => ({
                                      ...p,
                                      [gx.id]: { ok: valid.includes(val), expected: gx.correctAnswer },
                                    }));
                                  }}
                                  className="min-h-[38px] rounded-lg bg-slate-100 px-3.5 text-xs font-semibold text-slate-900 hover:bg-slate-200 whitespace-nowrap"
                                >
                                  Перевірити
                                </button>
                              </div>
                              {fixRes && (
                                <p className={fixRes.ok ? 'text-emerald-400' : 'text-rose-300'}>
                                  {fixRes.ok ? '✓ Точно виправлено! ' : `✗ Еталон: ${fixRes.expected}. `}
                                  {gx.explanationUk}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {weeklyPlan && weeklyPlan.matchedGrammarModules.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-[11px] font-semibold text-slate-300">
                          Рекомендовані модулі нової граматики з лайфхаками:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {weeklyPlan.matchedGrammarModules.slice(0, 4).map((mr) => (
                            <button
                              key={mr.id}
                              onClick={() => setTab('grammar')}
                              className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 text-left hover:border-emerald-600 transition-colors"
                            >
                              <p className="text-xs font-semibold text-slate-100 leading-snug">
                                {mr.titleUk}
                              </p>
                              <p className="mt-1 text-[11px] text-emerald-400 line-clamp-2">
                                Лайфхак: {mr.lifehackUk}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Зразки складних конструкцій
                </h3>
                {weeklyMeta.examplesJson.map((ex, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-slate-800 p-3.5 flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-100">{ex.en}</p>
                      <p className="mt-1 text-xs text-slate-400">{ex.uk}</p>
                    </div>
                    <button
                      onClick={() => speakEnglishWord(ex.en, dashboard.user.accent)}
                      className="min-h-[36px] min-w-[36px] shrink-0 flex items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
                      aria-label="Озвучити приклад"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-4 pt-2 border-t border-slate-800">
                <h3 className="text-sm font-bold text-slate-100">
                  Практика граматики (мікс часів, прийменники, артиклі, питання)
                </h3>
                {weeklyMeta.drills.map((d) => {
                  const chosen = drillAnswers[d.id];
                  const isCorrect = chosen === d.correctAnswer;
                  return (
                    <div
                      key={d.id}
                      className="rounded-xl border border-slate-800 p-4 space-y-3"
                    >
                      <p className="text-xs font-semibold text-emerald-400">{d.focusTag}</p>
                      <p className="text-xs text-slate-400">{d.promptUk}</p>
                      <p className="text-sm font-medium text-slate-100">{d.sentenceWithGapEn}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {d.options.map((opt) => {
                          const active = chosen === opt;
                          const style = !chosen
                            ? 'border-slate-700 hover:bg-slate-800'
                            : opt === d.correctAnswer
                              ? 'border-emerald-600 bg-emerald-950/50 text-emerald-200'
                              : active
                                ? 'border-rose-500 bg-rose-950/50 text-rose-200'
                                : 'border-slate-800 opacity-60';
                          return (
                            <button
                              key={opt}
                              onClick={() => setDrillAnswers((p) => ({ ...p, [d.id]: opt }))}
                              className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${style}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {chosen && (
                        <p
                          className={`text-xs leading-relaxed ${
                            isCorrect ? 'text-emerald-400' : 'text-rose-300'
                          }`}
                        >
                          {isCorrect ? '✓ Точно! ' : `✗ Правильно: ${d.correctAnswer}. `}
                          {d.explanationUk}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-800">
                <p className="text-xs font-semibold text-slate-400">
                  Вирази до теми (у словник додаються ЛИШЕ коли ти сама натиснеш «+ В словник»):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {weeklyMeta.targetWordsJson.map((tw) => (
                    <div
                      key={tw.en}
                      className="rounded-xl border border-slate-800 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-100 break-words">
                          {tw.en}
                        </p>
                        {tw.ipa && (
                          <p className="font-mono-script text-xs text-emerald-400">{tw.ipa}</p>
                        )}
                        <p className="text-xs text-slate-400 break-words">{tw.uk}</p>
                      </div>
                      <button
                        onClick={() =>
                          handleManualAddWord({
                            ...tw,
                            sourceLabel: `Тиждень ${weeklyMeta.orderNum}: ${weeklyMeta.grammarTopicUk}`,
                          })
                        }
                        className="min-h-[34px] shrink-0 rounded-lg border border-emerald-500 px-2.5 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-950/30"
                      >
                        + В словник
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-slate-950/60 p-4 space-y-2">
                <p className="text-xs font-bold text-slate-200">
                  Усне завдання для дебатів / самопрактики:
                </p>
                <p className="text-sm text-slate-300">{weeklyMeta.speakingPromptUk}</p>
              </div>

              {weekFeedback && (
                <p className="text-xs font-semibold text-emerald-400">{weekFeedback}</p>
              )}

              <button
                onClick={handleCompleteWeek}
                disabled={completingWeek}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {completingWeek ? 'Збереження...' : 'Я опрацювала тему тижня (зарахувати день)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: MISTAKES */}
      {tab === 'mistakes' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-100">
              Мої помилки ({mistakesList.length})
            </h2>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setExMode('common_mistakes_drill');
                  setExIdx(0);
                  setSelectedOption(null);
                  setExResult(null);
                  setTab('words_practice');
                }}
                className="min-h-[36px] rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-600"
              >
                Тренувати типові помилки ({allCommonMistakes.length})
              </button>
              <BookOpen className="h-4 w-4 text-slate-400" />
            </div>
          </div>
          {mistakesList.length === 0 ? (
            <p className="text-sm text-slate-400">Поки немає відкритих помилок.</p>
          ) : (
            <div className="space-y-3">
              {mistakesList.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl border p-4 space-y-1.5 ${
                    m.resolved ? 'border-slate-800 opacity-60' : 'border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-slate-400">{m.originalText}</p>
                    {!m.resolved && (
                      <button
                        onClick={() => handleResolveMistake(m.id)}
                        className="text-xs font-semibold text-emerald-400 hover:underline shrink-0"
                      >
                        Опрацьовано ✓
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-rose-300 line-through">{m.userFragment}</p>
                  <p className="text-sm font-semibold text-emerald-400">{m.correction}</p>
                  <p className="text-xs text-slate-300">
                    {m.explanationUk} · {m.ruleUk}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick Edit Word Modal inside English Workspace */}
      {quickEditWord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-100">Редагувати слово / вираз</h2>
              <button
                onClick={() => setQuickEditWord(null)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="text-xs text-slate-400">Англійською</label>
              <input
                value={qEn}
                onChange={(e) => setQEn(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Українською</label>
              <input
                value={qUk}
                onChange={(e) => setQUk(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Англійська IPA</label>
                <input
                  value={qIpa}
                  onChange={(e) => setQIpa(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 font-mono-script text-xs text-emerald-300"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Частина мови</label>
                <input
                  value={qPos}
                  onChange={(e) => setQPos(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400">Стан</label>
              <select
                value={qStatus}
                onChange={(e) => setQStatus(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
              >
                {['нове', 'не знаю', 'вчу', 'повторюю', 'вивчила', 'знаю'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                onClick={handleSaveQuickEdit}
                disabled={qSaving}
                className="flex-1 min-h-[42px] rounded-xl bg-emerald-700 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
              >
                {qSaving ? 'Збереження...' : 'Зберегти'}
              </button>
              <button
                onClick={() => setQuickEditWord(null)}
                className="flex-1 min-h-[42px] rounded-xl border border-slate-700 text-xs text-slate-300 hover:bg-slate-800"
              >
                Скасувати
              </button>
            </div>
          </div>
        </div>
      )}

      {showTaskModal && (
        <QuickTaskModal
          defaultDate={dashboard.today}
          defaultTrack="english"
          onClose={() => setShowTaskModal(false)}
          onSaved={onRefresh}
        />
      )}
      {showNoteModal && (
        <QuickNoteModal
          defaultDate={dashboard.today}
          defaultTrack="english"
          onClose={() => setShowNoteModal(false)}
          onSaved={onRefresh}
        />
      )}
    </div>
  );
};
