import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.ts';
import type {
  DashboardResponse,
  ScreenplayAnalysisNoteItem,
  ScreenwritingLogItem,
  StoryIdeaItem,
} from '../types/app.ts';
import {
  type RecommendedFilmItem,
  SCREENWRITING_SELF_QUESTIONS,
  UNIVERSAL_SCREENPLAY_QUESTIONS,
} from '../data/curriculumData.ts';
import { QuickNoteModal, QuickTaskModal } from './QuickAddModals.tsx';
import screenwritingDeskImg from '../assets/images/screenwriting_desk_scene_1796024926844.jpg';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Edit3,
  Feather,
  FileText,
  Film,
  Lightbulb,
  PenTool,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';

interface ScreenwritingWorkspaceProps {
  dashboard: DashboardResponse;
  onBack: () => void;
  onRefresh: () => void;
}

interface ScreenwritingResponse {
  recommendedFilms: RecommendedFilmItem[];
  watchedFilms: string[];
  analysisNotes: ScreenplayAnalysisNoteItem[];
  writingLogs: ScreenwritingLogItem[];
  totalPagesWritten: number;
  storyIdeas: StoryIdeaItem[];
  todayChecklist: {
    date: string;
    didWriteToday: boolean;
    analyzedAndRead: boolean;
    pagesWritten: number;
    scriptDone: boolean;
  };
}

const IDEA_STATUSES = ['нова', 'в розробці', 'синопсис', 'у сценарії'];

export const ScreenwritingWorkspace: React.FC<ScreenwritingWorkspaceProps> = ({
  dashboard,
  onBack,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<'writing_log' | 'film_analysis' | 'my_ideas'>(
    'writing_log'
  );
  const [data, setData] = useState<ScreenwritingResponse | null>(null);

  // Daily Checklist (Read, Analyze, Actual Pages Written)
  const [analyzedAndRead, setAnalyzedAndRead] = useState(false);
  const [didWriteToday, setDidWriteToday] = useState(false);
  const [pagesWritten, setPagesWritten] = useState<number>(0);
  const [checklistSaving, setChecklistSaving] = useState(false);
  const [checklistFeedback, setChecklistFeedback] = useState<string | null>(null);

  // Writing Reflection Journal Form (actual pages, what worked, what didn't, proud of, ideas, questions)
  const [logPages, setLogPages] = useState<number>(0);
  const [logProject, setLogProject] = useState('');
  const [whatWorkedUk, setWhatWorkedUk] = useState('');
  const [whatDidNotWorkUk, setWhatDidNotWorkUk] = useState('');
  const [proudOfUk, setProudOfUk] = useState('');
  const [ideasUk, setIdeasUk] = useState('');
  const [alsoAddToIdeaBank, setAlsoAddToIdeaBank] = useState(false);
  const [selfAnswers, setSelfAnswers] = useState<Record<string, string>>({});
  const [savingLog, setSavingLog] = useState(false);
  const [logFeedback, setLogFeedback] = useState<string | null>(null);
  const [promotedIdeaIds, setPromotedIdeaIds] = useState<Record<number, boolean>>({});

  // Film Analysis Form
  const [filmTitle, setFilmTitle] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [keyTakeaway, setKeyTakeaway] = useState('');
  const [savingAnalysis, setSavingAnalysis] = useState(false);
  const [analysisFeedback, setAnalysisFeedback] = useState<string | null>(null);

  // Watched films toggle
  const [watchingFilm, setWatchingFilm] = useState<string | null>(null);
  const [showWatchedList, setShowWatchedList] = useState(false);

  // Story Ideas ("Мої ідеї") CRUD
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaShortPlot, setIdeaShortPlot] = useState('');
  const [ideaGenre, setIdeaGenre] = useState('');
  const [ideaNotes, setIdeaNotes] = useState('');
  const [ideaStatus, setIdeaStatus] = useState('нова');
  const [editingIdeaId, setEditingIdeaId] = useState<number | null>(null);
  const [savingIdea, setSavingIdea] = useState(false);
  const [ideaFeedback, setIdeaFeedback] = useState<string | null>(null);

  // Quick Modals
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);

  const loadData = async () => {
    const res = await apiFetch<ScreenwritingResponse>('/api/screenwriting');
    setData(res);
    if (res.todayChecklist) {
      setAnalyzedAndRead(res.todayChecklist.analyzedAndRead);
      setDidWriteToday(res.todayChecklist.didWriteToday);
      setPagesWritten(res.todayChecklist.pagesWritten ?? 0);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  if (!data) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
        Завантаження простору сценаристики...
      </div>
    );
  }

  const handleSaveDailyChecklist = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setChecklistSaving(true);
    setChecklistFeedback(null);
    try {
      const actualPages = Math.max(0, Number(pagesWritten) || 0);
      const done = analyzedAndRead && didWriteToday && actualPages >= 5;
      await apiFetch('/api/screenwriting/daily-check', {
        method: 'POST',
        body: JSON.stringify({
          analyzedAndRead,
          didWriteToday,
          pagesWritten: actualPages,
          done,
        }),
      });
      setChecklistFeedback(
        done
          ? `Чекліст збережено: фактично написано ${actualPages} стор., день зараховано!`
          : `Зафіксовано ${actualPages} стор. за сьогодні. Для повного зарахування дня потрібно прочитати, проаналізувати й написати 5+ сторінок.`
      );
      await loadData();
      onRefresh();
    } catch (err: unknown) {
      setChecklistFeedback(err instanceof Error ? err.message : 'Помилка збереження чекліста');
    } finally {
      setChecklistSaving(false);
    }
  };

  const handleSaveWritingLog = async (e: React.FormEvent) => {
    e.preventDefault();
    const actualPages = Math.max(0, Number(logPages) || 0);
    const hasSelfAns = Object.values(selfAnswers).some((v) => String(v || '').trim().length > 0);
    if (
      actualPages === 0 &&
      !whatWorkedUk.trim() &&
      !whatDidNotWorkUk.trim() &&
      !proudOfUk.trim() &&
      !ideasUk.trim() &&
      !hasSelfAns
    ) {
      setLogFeedback('Вкажи кількість написаних сторінок або заповни хоча б одне поле рефлексії.');
      return;
    }

    setSavingLog(true);
    setLogFeedback(null);
    try {
      await apiFetch('/api/screenwriting/writing-log', {
        method: 'POST',
        body: JSON.stringify({
          date: dashboard.today,
          projectOrScene: logProject.trim() || 'Щоденні сторінки',
          pagesWritten: actualPages,
          whatWorkedUk: whatWorkedUk.trim(),
          whatDidNotWorkUk: whatDidNotWorkUk.trim(),
          proudOfUk: proudOfUk.trim(),
          ideasUk: ideasUk.trim(),
          questionAnswersJson: selfAnswers,
        }),
      });

      if (alsoAddToIdeaBank && ideasUk.trim()) {
        await apiFetch('/api/story-ideas', {
          method: 'POST',
          body: JSON.stringify({
            title: logProject.trim()
              ? `Ідея до «${logProject.trim()}»`
              : `Ідея від ${dashboard.today}`,
            shortPlot: ideasUk.trim(),
            genreOrFormat: 'Ідея з щоденника письма',
            notes: proudOfUk.trim() ? `Чим пишаюся: ${proudOfUk.trim()}` : null,
            status: 'нова',
          }),
        });
      }

      setLogPages(0);
      setLogProject('');
      setWhatWorkedUk('');
      setWhatDidNotWorkUk('');
      setProudOfUk('');
      setIdeasUk('');
      setAlsoAddToIdeaBank(false);
      setSelfAnswers({});
      setLogFeedback(
        `Запис збережено (${actualPages} фактичних стор.) і додано до загальної статистики!`
      );
      await loadData();
      onRefresh();
    } catch (err: unknown) {
      setLogFeedback(err instanceof Error ? err.message : 'Помилка збереження запису письма');
    } finally {
      setSavingLog(false);
    }
  };

  const handleDeleteWritingLog = async (id: number) => {
    await apiFetch(`/api/screenwriting/writing-log/${id}`, { method: 'DELETE' });
    await loadData();
    onRefresh();
  };

  const handlePromoteLogIdea = async (log: ScreenwritingLogItem) => {
    if (!log.ideasUk.trim()) return;
    await apiFetch('/api/story-ideas', {
      method: 'POST',
      body: JSON.stringify({
        title: log.projectOrScene
          ? `Ідея до «${log.projectOrScene}»`
          : `Ідея від ${log.date}`,
        shortPlot: log.ideasUk.trim(),
        genreOrFormat: 'Ідея з щоденника письма',
        notes: log.proudOfUk ? `Чим пишалася: ${log.proudOfUk}` : null,
        status: 'нова',
      }),
    });
    setPromotedIdeaIds((prev) => ({ ...prev, [log.id]: true }));
    await loadData();
  };

  const handleSaveAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFilm = filmTitle.trim();
    const hasAnyAnswer = Object.values(answers).some((v) => String(v || '').trim().length > 0);
    if (!cleanFilm || (!hasAnyAnswer && !keyTakeaway.trim())) {
      setAnalysisFeedback('Вкажи назву фільму та заповни хоча б одну відповідь або інсайт.');
      return;
    }

    setSavingAnalysis(true);
    setAnalysisFeedback(null);
    try {
      const observations = UNIVERSAL_SCREENPLAY_QUESTIONS.map((q) => {
        const val = (answers[q.key] || '').trim();
        return val ? `${q.labelUk}\n${val}` : '';
      })
        .filter(Boolean)
        .join('\n\n');

      await apiFetch('/api/screenwriting/analysis-note', {
        method: 'POST',
        body: JSON.stringify({
          date: dashboard.today,
          filmTitle: cleanFilm,
          answersJson: answers,
          observations,
          keyTakeaway: keyTakeaway.trim() || null,
          pagesWritten: Math.max(0, Number(pagesWritten) || 0),
          didWriteToday,
          analyzedAndRead: true,
        }),
      });

      setFilmTitle('');
      setAnswers({});
      setKeyTakeaway('');
      setAnalysisFeedback('Твій розбір і інсайти до фільму збережено!');
      await loadData();
      onRefresh();
    } catch (err: unknown) {
      setAnalysisFeedback(err instanceof Error ? err.message : 'Помилка збереження розбору');
    } finally {
      setSavingAnalysis(false);
    }
  };

  const handleDeleteAnalysis = async (id: number) => {
    await apiFetch(`/api/screenwriting/analysis-note/${id}`, { method: 'DELETE' });
    await loadData();
    onRefresh();
  };

  const handleMarkFilmWatched = async (film: RecommendedFilmItem) => {
    setWatchingFilm(film.id);
    try {
      const res = await apiFetch<{
        watchedFilms: string[];
        recommendedFilms: RecommendedFilmItem[];
      }>('/api/screenwriting/watch-film', {
        method: 'POST',
        body: JSON.stringify({ filmTitle: film.title }),
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              watchedFilms: res.watchedFilms,
              recommendedFilms: res.recommendedFilms,
            }
          : prev
      );
      setFilmTitle(film.title);
      setAnalysisFeedback(
        `«${film.title}» позначено як переглянутий — додано новий фільм у список праворуч, а назву підставлено у форму розбору.`
      );
    } finally {
      setWatchingFilm(null);
    }
  };

  const handleSaveIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaTitle.trim() || !ideaShortPlot.trim()) {
      setIdeaFeedback('Вкажи назву ідеї та короткий сюжет.');
      return;
    }
    setSavingIdea(true);
    setIdeaFeedback(null);
    try {
      if (editingIdeaId !== null) {
        await apiFetch(`/api/story-ideas/${editingIdeaId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: ideaTitle.trim(),
            shortPlot: ideaShortPlot.trim(),
            genreOrFormat: ideaGenre.trim() || null,
            notes: ideaNotes.trim() || null,
            status: ideaStatus,
          }),
        });
        setIdeaFeedback('Ідею оновлено!');
      } else {
        await apiFetch('/api/story-ideas', {
          method: 'POST',
          body: JSON.stringify({
            title: ideaTitle.trim(),
            shortPlot: ideaShortPlot.trim(),
            genreOrFormat: ideaGenre.trim() || null,
            notes: ideaNotes.trim() || null,
            status: ideaStatus,
          }),
        });
        setIdeaFeedback('Нову ідею додано до твого банку сюжетів!');
      }
      setEditingIdeaId(null);
      setIdeaTitle('');
      setIdeaShortPlot('');
      setIdeaGenre('');
      setIdeaNotes('');
      setIdeaStatus('нова');
      await loadData();
    } catch (err: unknown) {
      setIdeaFeedback(err instanceof Error ? err.message : 'Не вдалося зберегти ідею');
    } finally {
      setSavingIdea(false);
    }
  };

  const handleStartEditIdea = (idea: StoryIdeaItem) => {
    setEditingIdeaId(idea.id);
    setIdeaTitle(idea.title);
    setIdeaShortPlot(idea.shortPlot);
    setIdeaGenre(idea.genreOrFormat || '');
    setIdeaNotes(idea.notes || '');
    setIdeaStatus(idea.status || 'нова');
    setIdeaFeedback(null);
  };

  const handleUpdateIdeaStatus = async (ideaId: number, status: string) => {
    await apiFetch(`/api/story-ideas/${ideaId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadData();
  };

  const handleDeleteIdea = async (ideaId: number) => {
    await apiFetch(`/api/story-ideas/${ideaId}`, { method: 'DELETE' });
    if (editingIdeaId === ideaId) {
      setEditingIdeaId(null);
      setIdeaTitle('');
      setIdeaShortPlot('');
      setIdeaGenre('');
      setIdeaNotes('');
    }
    await loadData();
  };

  const pagesReady = Number(pagesWritten) >= 5;
  const writingLogs = data.writingLogs || [];
  const totalPagesAllTime = data.totalPagesWritten || 0;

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
              Сценаристика · Сторінки, рефлексія й ідеї
            </h1>
            <p className="text-xs text-slate-400">
              Фактично написані сторінки · Що вийшло і що ні · Чим пишаюся · Питання та розбір фільмів
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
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

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800">
        <img
          src={screenwritingDeskImg}
          alt="Робочий стіл сценаристки"
          referrerPolicy="no-referrer"
          className="h-36 sm:h-44 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-transparent flex flex-col justify-end p-5 sm:p-6">
          <p className="text-xs text-emerald-300">
            Живий щоденник сценаристки · Реальний обсяг сторінок та чесний аналіз сцени
          </p>
          <h2 className="mt-1 text-xl sm:text-2xl font-bold text-white">
            Фіксуй фактично написані сторінки, перемоги дня, складнощі й нові ідеї
          </h2>
        </div>
      </div>

      {/* Actual Writing KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-slate-400">Фактично сьогодні</p>
          <p className="mt-1 text-2xl font-bold text-slate-50 tabular-nums">
            {data.todayChecklist.pagesWritten}{' '}
            <span className="text-xs font-normal text-slate-400">стор. (ціль 5+)</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-slate-400">Усього написано</p>
          <p className="mt-1 text-2xl font-bold text-emerald-400 tabular-nums">
            {totalPagesAllTime} <span className="text-xs font-normal text-slate-400">стор.</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-slate-400">Записів письма</p>
          <p className="mt-1 text-2xl font-bold text-slate-50 tabular-nums">{writingLogs.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs text-slate-400">Розборів / Ідей</p>
          <p className="mt-1 text-2xl font-bold text-slate-50 tabular-nums">
            {data.analysisNotes.length} / {data.storyIdeas.length}
          </p>
        </div>
      </div>

      {/* Daily Checklist: Read + Analyze + Actual Pages */}
      <form
        onSubmit={handleSaveDailyChecklist}
        className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-slate-100">
                Щоденний чекліст сценаристки ({dashboard.today})
              </h2>
              <p className="text-xs text-slate-400">
                Позначай прочитаний сценарій і фактичну кількість написаних сторінок за день.
              </p>
            </div>
          </div>
          <span
            className={`text-xs font-semibold tabular-nums ${
              data.todayChecklist.scriptDone ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {data.todayChecklist.scriptDone ? 'День зараховано' : 'У процесі'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setAnalyzedAndRead((v) => !v)}
            className={`min-h-[52px] flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
              analyzedAndRead
                ? 'border-emerald-700 bg-emerald-950/35 text-emerald-200'
                : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:bg-slate-800/70'
            }`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                analyzedAndRead ? 'border-emerald-500 bg-emerald-600 text-white' : 'border-slate-600'
              }`}
            >
              {analyzedAndRead && <Check className="h-3.5 w-3.5" />}
            </span>
            <span className="text-xs sm:text-sm font-medium">
              Прочитала сценарій і проаналізувала
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDidWriteToday((v) => !v)}
            className={`min-h-[52px] flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
              didWriteToday
                ? 'border-emerald-700 bg-emerald-950/35 text-emerald-200'
                : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:bg-slate-800/70'
            }`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                didWriteToday ? 'border-emerald-500 bg-emerald-600 text-white' : 'border-slate-600'
              }`}
            >
              {didWriteToday && <Check className="h-3.5 w-3.5" />}
            </span>
            <span className="text-xs sm:text-sm font-medium">
              Написала сьогодні свій текст / сцену
            </span>
          </button>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2.5 flex items-center justify-between gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Фактично сторінок (ціль 5+)
              </label>
              <p
                className={`text-[11px] tabular-nums ${pagesReady ? 'text-emerald-400' : 'text-amber-400'}`}
              >
                {pagesReady
                  ? 'Норму 5+ сторінок виконано'
                  : `Ще ${Math.max(0, 5 - (Number(pagesWritten) || 0))} стор. до норми`}
              </p>
            </div>
            <input
              type="number"
              min={0}
              max={200}
              value={pagesWritten}
              onChange={(e) => {
                const val = Math.max(0, Number(e.target.value) || 0);
                setPagesWritten(val);
                if (val > 0) setDidWriteToday(true);
              }}
              className="w-20 min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-center text-sm font-bold text-slate-100 tabular-nums"
            />
          </div>
        </div>

        {checklistFeedback && (
          <p className="text-xs font-medium text-emerald-400">{checklistFeedback}</p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={checklistSaving}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-slate-100 px-5 text-xs font-semibold text-slate-900 hover:bg-slate-200 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {checklistSaving ? 'Збереження...' : 'Зберегти чекліст дня'}
          </button>
        </div>
      </form>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-1.5">
        <button
          onClick={() => setActiveTab('writing_log')}
          className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'writing_log'
              ? 'bg-emerald-700 text-white'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <PenTool className="h-4 w-4" />
          Щоденник письма і сторінки ({writingLogs.length})
        </button>
        <button
          onClick={() => setActiveTab('film_analysis')}
          className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'film_analysis'
              ? 'bg-emerald-700 text-white'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Film className="h-4 w-4" />
          Розбір фільмів ({data.analysisNotes.length})
        </button>
        <button
          onClick={() => setActiveTab('my_ideas')}
          className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'my_ideas'
              ? 'bg-emerald-700 text-white'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Lightbulb className="h-4 w-4" />
          Мої ідеї ({data.storyIdeas.length})
        </button>
      </div>

      {/* TAB 1: DAILY WRITING JOURNAL (ACTUAL PAGES, WHAT WORKED/DIDN'T, PROUD OF, IDEAS, CRAFT QUESTIONS) */}
      {activeTab === 'writing_log' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveWritingLog}
            className="lg:col-span-6 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-100">
                Щоденний звіт письма
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Запиши, скільки сторінок фактично написала, що вийшло, що варто докрутити, чим пишаєшся та які ідеї з’явилися.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Фактично написано стор. *
                </label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={logPages}
                  onChange={(e) => setLogPages(Math.max(0, Number(e.target.value) || 0))}
                  className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm font-bold text-slate-100 tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Над яким проєктом / сценою працювала
                </label>
                <input
                  value={logProject}
                  onChange={(e) => setLogProject(e.target.value)}
                  placeholder="Напр.: Пілот, сцена знайомства в кав’ярні..."
                  className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100 placeholder:text-slate-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-300 mb-1">
                Що вийшло найкраще?
              </label>
              <textarea
                rows={2}
                value={whatWorkedUk}
                onChange={(e) => setWhatWorkedUk(e.target.value)}
                placeholder="Живий діалог, несподіваний фінал сцени, точний ритм..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-amber-300 mb-1">
                Що НЕ вийшло або де застрягла?
              </label>
              <textarea
                rows={2}
                value={whatDidNotWorkUk}
                onChange={(e) => setWhatDidNotWorkUk(e.target.value)}
                placeholder="Перехід між репліками затягнувся, мотивація героя поки слабка..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-sky-300 mb-1">
                Чим пишаюся сьогодні?
              </label>
              <textarea
                rows={2}
                value={proudOfUk}
                onChange={(e) => setProudOfUk(e.target.value)}
                placeholder="Не злякалася чистого аркуша, знайшла сильну метафору, дотиснула сцену..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-200">
                Які ідеї з’явилися під час письма?
              </label>
              <textarea
                rows={2}
                value={ideasUk}
                onChange={(e) => setIdeasUk(e.target.value)}
                placeholder="Новий поворот, сюжетна гілка, характерний образ..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500"
              />
              {ideasUk.trim().length > 0 && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alsoAddToIdeaBank}
                    onChange={(e) => setAlsoAddToIdeaBank(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-emerald-600"
                  />
                  Одразу зберегти цю ідею у вкладку «Мої ідеї»
                </label>
              )}
            </div>

            {/* Craft self-check questions */}
            <div className="pt-2 border-t border-slate-800 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Питання самоперевірки до написаних сторінок
              </p>
              {SCREENWRITING_SELF_QUESTIONS.map((q) => (
                <div key={q.key}>
                  <label className="block text-xs font-semibold text-slate-200 mb-1">
                    {q.labelUk}
                  </label>
                  <textarea
                    rows={2}
                    value={selfAnswers[q.key] || ''}
                    onChange={(e) =>
                      setSelfAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))
                    }
                    placeholder={q.placeholderUk}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500"
                  />
                </div>
              ))}
            </div>

            {logFeedback && (
              <p className="text-xs font-medium text-emerald-400">{logFeedback}</p>
            )}

            <button
              type="submit"
              disabled={savingLog}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {savingLog ? 'Збереження...' : 'Зберегти запис і фактичні сторінки'}
            </button>
          </form>

          {/* Saved Writing Logs */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-100">
                Історія письма ({writingLogs.length})
              </h3>
              <span className="text-xs text-emerald-400 font-semibold tabular-nums">
                Разом: {totalPagesAllTime} стор.
              </span>
            </div>

            {writingLogs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
                Поки немає записів письма. Впиши ліворуч фактичну кількість сторінок і власні спостереження за сьогодні.
              </div>
            ) : (
              <div className="space-y-3">
                {writingLogs.map((log) => {
                  const hasSelfAnswers =
                    log.questionAnswersJson &&
                    Object.values(log.questionAnswersJson).some((v) => String(v || '').trim());

                  return (
                    <article
                      key={log.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs text-slate-400 tabular-nums">
                            {log.date} ·{' '}
                            <strong className="text-emerald-400">
                              Фактично: {log.pagesWritten} стор.
                            </strong>
                          </p>
                          <h4 className="mt-0.5 text-base font-bold text-slate-100">
                            {log.projectOrScene}
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteWritingLog(log.id)}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400"
                          aria-label="Видалити запис"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {log.whatWorkedUk && (
                        <div className="text-xs space-y-0.5">
                          <p className="font-semibold text-emerald-400">Що вийшло:</p>
                          <p className="text-sm text-slate-200 whitespace-pre-wrap">
                            {log.whatWorkedUk}
                          </p>
                        </div>
                      )}

                      {log.whatDidNotWorkUk && (
                        <div className="text-xs space-y-0.5">
                          <p className="font-semibold text-amber-400">Що не вийшло / покращити:</p>
                          <p className="text-sm text-slate-200 whitespace-pre-wrap">
                            {log.whatDidNotWorkUk}
                          </p>
                        </div>
                      )}

                      {log.proudOfUk && (
                        <div className="rounded-lg bg-slate-900/90 p-2.5 text-xs space-y-0.5">
                          <p className="font-semibold text-sky-400 inline-flex items-center gap-1">
                            <Award className="h-3.5 w-3.5" />
                            Чим пишаюся:
                          </p>
                          <p className="text-sm text-slate-100 whitespace-pre-wrap">
                            {log.proudOfUk}
                          </p>
                        </div>
                      )}

                      {log.ideasUk && (
                        <div className="text-xs space-y-1.5 border-t border-slate-800/80 pt-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold text-slate-300">Ідеї:</p>
                            {!promotedIdeaIds[log.id] ? (
                              <button
                                type="button"
                                onClick={() => void handlePromoteLogIdea(log)}
                                className="text-[11px] font-semibold text-emerald-400 hover:underline"
                              >
                                + У «Мої ідеї»
                              </button>
                            ) : (
                              <span className="text-[11px] font-medium text-emerald-400">
                                Додано в «Мої ідеї» ✓
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-200 whitespace-pre-wrap">{log.ideasUk}</p>
                        </div>
                      )}

                      {hasSelfAnswers && (
                        <div className="space-y-1.5 border-t border-slate-800/80 pt-2">
                          {SCREENWRITING_SELF_QUESTIONS.map((q) => {
                            const ans = log.questionAnswersJson?.[q.key]?.trim();
                            if (!ans) return null;
                            return (
                              <div key={q.key} className="text-xs space-y-0.5">
                                <p className="font-semibold text-slate-400">{q.labelUk}</p>
                                <p className="text-sm text-slate-200 whitespace-pre-wrap">{ans}</p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FILM & SCRIPT ANALYSIS */}
      {activeTab === 'film_analysis' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-5">
            <form
              onSubmit={handleSaveAnalysis}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4"
            >
              <div>
                <h2 className="text-lg font-bold text-slate-100">
                  Мій розбір фільму чи сценарію
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Впиши назву будь-якого фільму й відповідай на запитання, щоб формувати власні інсайти.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Назва фільму або серіалу *
                </label>
                <input
                  value={filmTitle}
                  onChange={(e) => setFilmTitle(e.target.value)}
                  placeholder="Напр.: Початок, Стрінгер, Тар, або обери зі списку праворуч..."
                  className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100 placeholder:text-slate-500"
                />
              </div>

              <div className="space-y-3.5 pt-1">
                {UNIVERSAL_SCREENPLAY_QUESTIONS.map((q) => (
                  <div key={q.key}>
                    <label className="block text-xs font-semibold text-slate-200 mb-1">
                      {q.labelUk}
                    </label>
                    <textarea
                      rows={2}
                      value={answers[q.key] || ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))
                      }
                      placeholder={q.placeholderUk}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Короткий висновок / що переношу у свій сценарій (за бажанням)
                </label>
                <input
                  value={keyTakeaway}
                  onChange={(e) => setKeyTakeaway(e.target.value)}
                  placeholder="Головне правило або знахідка для твого тексту..."
                  className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100 placeholder:text-slate-500"
                />
              </div>

              {analysisFeedback && (
                <p className="text-xs font-medium text-emerald-400">{analysisFeedback}</p>
              )}

              <button
                type="submit"
                disabled={savingAnalysis}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {savingAnalysis ? 'Збереження...' : 'Зберегти мої інсайти до фільму'}
              </button>
            </form>

            {/* Saved User Film Analyses */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-100">
                Мої розбори й інсайти ({data.analysisNotes.length})
              </h3>
              {data.analysisNotes.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Поки немає твоїх розборів. Впиши перший фільм вище й заповни відповіді.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.analysisNotes.map((note) => {
                    const hasStructuredAnswers =
                      note.answersJson &&
                      Object.values(note.answersJson).some((v) => String(v || '').trim());

                    return (
                      <article
                        key={note.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs text-slate-400 tabular-nums">
                              {note.date}
                              {typeof note.pagesWritten === 'number' && note.pagesWritten > 0
                                ? ` · Написано: ${note.pagesWritten} стор.`
                                : ''}
                            </p>
                            <h4 className="mt-0.5 text-base font-bold text-slate-100">
                              {note.filmTitle}
                            </h4>
                          </div>
                          <button
                            onClick={() => handleDeleteAnalysis(note.id)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400"
                            aria-label="Видалити розбір"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {hasStructuredAnswers ? (
                          <div className="space-y-2 pt-1">
                            {UNIVERSAL_SCREENPLAY_QUESTIONS.map((q) => {
                              const ans = note.answersJson?.[q.key]?.trim();
                              if (!ans) return null;
                              return (
                                <div key={q.key} className="text-xs space-y-0.5">
                                  <p className="font-semibold text-slate-400">{q.labelUk}</p>
                                  <p className="text-sm text-slate-200 whitespace-pre-wrap">{ans}</p>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-200 whitespace-pre-wrap">
                            {note.observations}
                          </p>
                        )}

                        {note.keyTakeaway && (
                          <p className="pt-1 text-xs font-semibold text-emerald-400">
                            Висновок для сценарію: {note.keyTakeaway}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar: Recommended Films */}
          <aside className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  Що варто подивитися й розібрати
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Лише рекомендації без готового аналізу. Коли натискаєш «Подивилася», у списку з’являється новий фільм, а назва підставляється для твоїх інсайтів.
                </p>
              </div>

              {data.recommendedFilms.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Ти переглянула всі фільми з рекомендаційного пулу! Продовжуй додавати власні назви у формі ліворуч.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {data.recommendedFilms.map((film) => (
                    <li
                      key={film.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 flex flex-col gap-2.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-100">{film.title}</p>
                        <p className="text-xs text-slate-400 tabular-nums">
                          {film.year} · {film.genre}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={watchingFilm === film.id}
                          onClick={() => handleMarkFilmWatched(film)}
                          className="min-h-[36px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-60 whitespace-nowrap"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {watchingFilm === film.id ? 'Оновлюю...' : 'Подивилася'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setFilmTitle(film.title)}
                          className="min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap"
                        >
                          Розібрати
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {data.watchedFilms.length > 0 && (
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowWatchedList((v) => !v)}
                    className="text-xs font-semibold text-slate-400 hover:text-slate-200"
                  >
                    {showWatchedList
                      ? `Сховати переглянуті (${data.watchedFilms.length})`
                      : `Показати переглянуті (${data.watchedFilms.length})`}
                  </button>
                  {showWatchedList && (
                    <ul className="space-y-1 text-xs text-slate-400">
                      {data.watchedFilms.map((wf) => (
                        <li key={wf} className="flex items-center justify-between gap-2">
                          <span>{wf}</span>
                          <button
                            type="button"
                            onClick={() => setFilmTitle(wf)}
                            className="text-emerald-400 hover:underline shrink-0"
                          >
                            Розібрати
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 3: MY STORY IDEAS ("МОЇ ІДЕЇ") */}
      {activeTab === 'my_ideas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveIdea}
            className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Feather className="h-5 w-5 text-emerald-400" />
                <h2 className="text-base font-bold text-slate-100">
                  {editingIdeaId !== null ? 'Редагувати ідею' : 'Нова ідея сценарію'}
                </h2>
              </div>
              {editingIdeaId !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingIdeaId(null);
                    setIdeaTitle('');
                    setIdeaShortPlot('');
                    setIdeaGenre('');
                    setIdeaNotes('');
                    setIdeaStatus('нова');
                  }}
                  className="text-xs text-slate-400 hover:text-slate-200"
                >
                  Скасувати
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Назва ідеї / проєкту *
              </label>
              <input
                value={ideaTitle}
                onChange={(e) => setIdeaTitle(e.target.value)}
                placeholder="Напр.: Нічна зміна в архіві"
                className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Жанр або формат
                </label>
                <input
                  value={ideaGenre}
                  onChange={(e) => setIdeaGenre(e.target.value)}
                  placeholder="Повний метр, трилер, серіал..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Статус</label>
                <select
                  value={ideaStatus}
                  onChange={(e) => setIdeaStatus(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                >
                  {IDEA_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Короткий сюжет / логлайн *
              </label>
              <textarea
                rows={4}
                value={ideaShortPlot}
                onChange={(e) => setIdeaShortPlot(e.target.value)}
                placeholder="Про кого історія, чого прагне герой, що йде не так і чим усе ускладнюється..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Додаткові нотатки (сцени, репліки, персонажі)
              </label>
              <textarea
                rows={3}
                value={ideaNotes}
                onChange={(e) => setIdeaNotes(e.target.value)}
                placeholder="Деталі, образи або поворотні точки..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-slate-100"
              />
            </div>

            {ideaFeedback && (
              <p className="text-xs font-medium text-emerald-400">{ideaFeedback}</p>
            )}

            <button
              type="submit"
              disabled={savingIdea}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {savingIdea
                ? 'Збереження...'
                : editingIdeaId !== null
                  ? 'Оновити ідею'
                  : 'Зберегти ідею сюжету'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-100">
                  Банк моїх ідей ({data.storyIdeas.length})
                </h2>
              </div>

              {data.storyIdeas.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
                  Тут зберігаються твої сюжети, логлайни й майбутні сценарії. Додай першу ідею ліворуч.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.storyIdeas.map((idea) => (
                    <article
                      key={idea.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-bold text-slate-100">{idea.title}</h3>
                          <p className="text-xs text-slate-400">
                            {idea.genreOrFormat ? `${idea.genreOrFormat} · ` : ''}
                            Статус: {idea.status}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={idea.status}
                            onChange={(e) => handleUpdateIdeaStatus(idea.id, e.target.value)}
                            aria-label="Статус ідеї"
                            className="min-h-[34px] rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-200"
                          >
                            {IDEA_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleStartEditIdea(idea)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                            aria-label="Редагувати ідею"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteIdea(idea.id)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-700 text-rose-400 hover:bg-rose-950/40"
                            aria-label="Видалити ідею"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                        {idea.shortPlot}
                      </p>

                      {idea.notes && (
                        <p className="text-xs text-slate-400 whitespace-pre-wrap border-t border-slate-800 pt-2">
                          Нотатки: {idea.notes}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showTaskModal && (
        <QuickTaskModal
          defaultDate={dashboard.today}
          defaultTrack="screenwriting"
          onClose={() => setShowTaskModal(false)}
          onSaved={onRefresh}
        />
      )}
      {showNoteModal && (
        <QuickNoteModal
          defaultDate={dashboard.today}
          defaultTrack="screenwriting"
          defaultTitle={
            logProject.trim()
              ? `Сценарій: ${logProject.trim()}`
              : filmTitle.trim()
                ? `Сценарій: ${filmTitle.trim()}`
                : 'Сценаристика'
          }
          onClose={() => setShowNoteModal(false)}
          onSaved={onRefresh}
        />
      )}
    </div>
  );
};
