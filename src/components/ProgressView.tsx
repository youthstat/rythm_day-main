import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.ts';
import type {
  DashboardGamificationSummary,
  DashboardResponse,
  DebateItem,
  SelfDevEntryItem,
  WordItem,
} from '../types/app.ts';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Gift,
  Layers,
  Lock,
  Sparkles,
  Trophy,
} from 'lucide-react';

interface ProgressViewProps {
  dashboard: DashboardResponse;
  onRefresh: () => void;
}

interface ProgressResponse {
  today: string;
  plans: Array<{
    date: string;
    englishDone: boolean;
    yogaDone: boolean;
    debatesDone: boolean;
    selfDevDone: boolean;
    scriptDone: boolean;
    isMinimalDay: boolean;
  }>;
  statusCounts: Record<string, number>;
  newWordsWeek: number;
  lessonsCompleted: number;
  accuracyByType: Array<{ type: string; total: number; accuracy: number }>;
  hardestWords: WordItem[];
  debates: {
    totalMinutes: number;
    sessionsCount: number;
    recent: DebateItem[];
  };
  selfDev: {
    entriesCount: number;
    recent: SelfDevEntryItem[];
  };
  screenwriting: {
    analysesCount: number;
  };
  tasksCompleted: number;
  tasksOpen: number;
  gamification?: DashboardGamificationSummary;
}

function renderBadgeIcon(iconKey: string, unlocked: boolean) {
  const cls = `h-5 w-5 ${unlocked ? 'text-amber-300' : 'text-slate-600'}`;
  switch (iconKey) {
    case 'flame':
      return <Flame className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
    case 'compass':
      return <Compass className={cls} />;
    case 'trophy':
      return <Trophy className={cls} />;
    case 'book':
      return <BookOpen className={cls} />;
    case 'award':
      return <Award className={cls} />;
    case 'check':
      return <CheckCircle2 className={cls} />;
    case 'layers':
      return <Layers className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

export const ProgressView: React.FC<ProgressViewProps> = ({ dashboard, onRefresh }) => {
  const [data, setData] = useState<ProgressResponse | null>(null);
  const [claimLoading, setClaimLoading] = useState(false);
  const [sundayWentWell, setSundayWentWell] = useState('');
  const [sundayHard, setSundayHard] = useState('');
  const [sundayGoal, setSundayGoal] = useState('');
  const [sundaySaved, setSundaySaved] = useState(false);
  const [sundayError, setSundayError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<ProgressResponse>('/api/progress').then(setData).catch(console.error);
  }, [dashboard]);

  const handleClaimDaily = async () => {
    setClaimLoading(true);
    try {
      await apiFetch('/api/gamification/claim-daily', { method: 'POST' });
      onRefresh();
    } finally {
      setClaimLoading(false);
    }
  };

  const handleSaveSundayReview = async () => {
    if (!sundayWentWell.trim() && !sundayHard.trim() && !sundayGoal.trim()) {
      setSundayError('Заповни хоча б одне поле перед збереженням.');
      return;
    }
    setSundayError(null);
    try {
      await apiFetch('/api/notes', {
        method: 'POST',
        body: JSON.stringify({
          track: 'weekly_review',
          title: 'Щонедільний огляд тижня',
          content: `Що вийшло: ${sundayWentWell}\nЩо було важко: ${sundayHard}\nОдна ціль на тиждень: ${sundayGoal}`,
        }),
      });
      setSundaySaved(true);
      setSundayWentWell('');
      setSundayHard('');
      setSundayGoal('');
    } catch (err: unknown) {
      setSundayError(err instanceof Error ? err.message : 'Не вдалося зберегти огляд');
    }
  };

  if (!data) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
        Завантаження прогресу...
      </div>
    );
  }

  const g = data.gamification || dashboard.gamification;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50">
            Прогрес, нагороди та частотність
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Серії щоденних входів, рівень, відзнаки, обсяг виконаної роботи й точність тренажерів.
          </p>
        </div>

        {!g.todayCheckedIn && (
          <button
            type="button"
            disabled={claimLoading}
            onClick={handleClaimDaily}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            <Gift className="h-4 w-4" />
            {claimLoading
              ? 'Нарахування...'
              : `Забрати бонус дня (+${g.nextCheckInReward.xp} XP)`}
          </button>
        )}
      </div>

      {/* Gamification Overview & Level Card */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <p className="text-xs text-slate-400">Твій рівень</p>
            <p className="mt-1 text-xl font-bold text-slate-50">Рівень {g.level}</p>
            <p className="mt-0.5 text-xs font-medium text-emerald-400">{g.levelTitleUk}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <p className="text-xs text-slate-400">Частотність входів</p>
            <p className="mt-1 text-xl font-bold text-amber-300">{g.currentVisitStreak} дн. поспіль</p>
            <p className="mt-0.5 text-xs text-slate-400">
              Рекорд: {g.bestVisitStreak} · Усього днів: {g.totalVisitDays}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <p className="text-xs text-slate-400">Досвід та іскри</p>
            <p className="mt-1 text-xl font-bold text-emerald-300">{g.xp} XP</p>
            <p className="mt-0.5 text-xs text-slate-400">Іскор у скарбничці: {g.sparks}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <p className="text-xs text-slate-400">Виконано сьогодні</p>
            <p className="mt-1 text-xl font-bold text-slate-50">{g.todayCompletion.overallPercent}%</p>
            <p className="mt-0.5 text-xs text-slate-400">
              {g.todayCompletion.tracksDone}/5 напрямів · {g.todayCompletion.exercisesDoneToday} вправ
            </p>
          </div>
        </div>

        <div className="space-y-1.5 tabular-nums">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Шкала рівня ({g.levelTitleUk})</span>
            <span>
              {g.xpIntoLevel} / {g.xpForNextLevel} XP ({g.levelProgressPct}%)
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-400 transition-all duration-500"
              style={{ width: `${g.levelProgressPct}%` }}
            />
          </div>
        </div>

        {/* 14-day Online Visit & Execution Frequency */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-100">
              Останні 14 днів у мережі та виконання плану
            </h2>
            <span className="text-xs text-slate-400">
              Позначено дні входу, бонус і кількість виконаних напрямів (0–5)
            </span>
          </div>
          <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5 tabular-nums">
            {g.visitedLast14Days.map((day) => (
              <div
                key={day.date}
                title={`${day.date}: ${day.visited ? 'був вхід' : 'пропуск'} · ${day.completedTracks}/5 напрямів`}
                className={`rounded-xl border p-2 text-center text-[11px] ${
                  day.completedTracks === 5
                    ? 'border-emerald-600 bg-emerald-950/60 text-emerald-200'
                    : day.visited
                      ? 'border-emerald-800/70 bg-slate-950 text-slate-200'
                      : 'border-slate-800/70 bg-slate-950/40 text-slate-500'
                }`}
              >
                <span className="block font-medium">{day.date.slice(8)}</span>
                <span className="block text-[10px] mt-0.5">
                  {day.visited ? `${day.completedTracks}/5` : '—'}
                </span>
                <span className="block text-[9px] text-amber-300">
                  {day.claimedGift ? '★' : day.visited ? '•' : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Streaks KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 tabular-nums">
        {[
          {
            label: 'Англійська',
            val: `${dashboard.streaks.english} дн.`,
            sub: `Уроків тижня: ${data.lessonsCompleted}`,
          },
          {
            label: 'Йога',
            val: `${dashboard.streaks.yoga} дн.`,
            sub: 'Послідовна серія',
          },
          {
            label: 'Дебати',
            val: `${dashboard.streaks.debates} дн.`,
            sub: `${data.debates.sessionsCount} сесій · ${data.debates.totalMinutes} хв`,
          },
          {
            label: 'Щось нове',
            val: `${dashboard.streaks.selfDev} дн.`,
            sub: `Нотаток: ${data.selfDev.entriesCount}`,
          },
          {
            label: 'Сценаристика',
            val: `${dashboard.streaks.screenwriting} дн.`,
            sub: `Розборів: ${data.screenwriting.analysesCount}`,
          },
          {
            label: 'Завдання й дедлайни',
            val: `${data.tasksCompleted} вик.`,
            sub: `Активних: ${data.tasksOpen}`,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
          >
            <p className="text-xs text-slate-400">{kpi.label}</p>
            <p className="mt-1 text-xl font-bold text-slate-50">{kpi.val}</p>
            <p className="mt-1 text-xs text-slate-400">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Achievements & Recent Reward Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-100">
              Колекція відзнак ({g.unlockedBadges.length} / {g.allBadgesCatalog.length})
            </h2>
            <span className="text-xs text-slate-400">Відкриваються за регулярність і виконання</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {g.allBadgesCatalog.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-xl border p-3.5 space-y-1.5 ${
                  badge.unlocked
                    ? 'border-amber-600/60 bg-amber-950/20'
                    : 'border-slate-800 bg-slate-950/50 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  {renderBadgeIcon(badge.iconKey, badge.unlocked)}
                  {badge.unlocked ? (
                    <span className="text-[11px] font-semibold text-emerald-400 tabular-nums">
                      {badge.earnedAt}
                    </span>
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-600" />
                  )}
                </div>
                <p className="text-sm font-semibold text-slate-100">{badge.titleUk}</p>
                <p className="text-xs text-slate-400 leading-snug">{badge.descriptionUk}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-100">Останні нагороди</h2>
          {g.recentRewards.length === 0 ? (
            <p className="text-xs text-slate-400">
              Забери щоденний бонус на головній або виконай перше завдання, щоб отримати XP та іскри.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800 text-xs tabular-nums">
              {g.recentRewards.map((r) => (
                <li key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-200 truncate">{r.titleUk}</p>
                    <p className="text-[11px] text-slate-500">{r.date}</p>
                  </div>
                  <span className="font-semibold text-emerald-400 shrink-0">
                    +{r.xp} XP · +{r.sparks} іск.
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Calendar Heatmap (last 28 days) */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-100">Календар виконання (останні дні)</h2>
          <span className="text-xs text-slate-400">0–5 напрямів на день</span>
        </div>
        {data.plans.length === 0 ? (
          <p className="text-xs text-slate-400">Поки немає записів активності.</p>
        ) : (
          <div className="grid grid-cols-7 gap-2 tabular-nums">
            {data.plans
              .slice(0, 28)
              .reverse()
              .map((p) => {
                const count = [
                  p.englishDone,
                  p.yogaDone,
                  p.debatesDone,
                  p.selfDevDone,
                  p.scriptDone,
                ].filter(Boolean).length;
                const bg =
                  count === 5
                    ? 'bg-emerald-700 text-white'
                    : count >= 3
                      ? 'bg-emerald-900/70 text-emerald-100'
                      : count >= 1
                        ? 'bg-slate-800 text-slate-200'
                        : 'bg-slate-950 text-slate-500 border border-slate-800/70';
                return (
                  <div
                    key={p.date}
                    title={`${p.date}: ${count}/5`}
                    className={`rounded-xl p-2 text-center text-xs font-medium ${bg}`}
                  >
                    <span className="block">{p.date.slice(5)}</span>
                    <span className="block text-[10px] opacity-80">{count}/5</span>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Word Statuses & Accuracy + Debates / Self-dev */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">Прогрес слів за статусами</h2>
            <span className="text-xs text-slate-400 tabular-nums">
              +{data.newWordsWeek} за 7 днів
            </span>
          </div>
          <div className="space-y-2.5 tabular-nums">
            {Object.entries(data.statusCounts).map(([status, cnt]) => {
              const total = Object.values(data.statusCounts).reduce((a, b) => a + b, 0) || 1;
              const pct = Math.round((cnt / total) * 100);
              return (
                <div key={status} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="capitalize font-medium text-slate-300">{status}</span>
                    <span className="text-slate-400">
                      {cnt} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {data.hardestWords.length > 0 && (
            <div className="pt-3 border-t border-slate-800">
              <p className="text-xs font-semibold text-slate-400 mb-2">
                Найскладніші слова («не знаю» / часті помилки):
              </p>
              <p className="text-sm text-slate-200">
                {data.hardestWords.map((w) => `${w.en} (${w.uk})`).join(' · ')}
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-100">
              Точність вправ, дебати та «Щось нове»
            </h2>
            <span className="text-xs font-semibold text-emerald-400 tabular-nums">
              За 7 днів: {dashboard.accuracy7d}%
            </span>
          </div>
          {data.accuracyByType.length === 0 ? (
            <p className="text-xs text-slate-400">
              Виконай перші вправи зі слів або флеш-картки, щоб побачити живу точність по кожному типу.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800 text-sm tabular-nums">
              {data.accuracyByType.map((item) => (
                <li key={item.type} className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-300">{item.type}</span>
                  <span className="font-semibold text-slate-100">
                    {item.accuracy}% ({item.total} спроб)
                  </span>
                </li>
              ))}
            </ul>
          )}

          {data.debates.recent.length > 0 && (
            <div className="pt-3 border-t border-slate-800">
              <p className="text-xs font-semibold text-slate-400 mb-2">Останні сесії дебатів:</p>
              <ul className="space-y-1 text-xs text-slate-300 tabular-nums">
                {data.debates.recent.slice(0, 4).map((d) => (
                  <li key={d.id}>
                    {d.date} · {d.durationMinutes} хв · {d.topic}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.selfDev.recent.length > 0 && (
            <div className="pt-3 border-t border-slate-800">
              <p className="text-xs font-semibold text-slate-400 mb-2">
                Останні нотатки «Щось нове»:
              </p>
              <ul className="space-y-1 text-xs text-slate-300">
                {data.selfDev.recent.slice(0, 4).map((e) => (
                  <li key={e.id}>
                    {e.date} · {e.insight.slice(0, 70)}
                    {e.insight.length > 70 ? '...' : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Sunday Weekly Review */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-100">Щонедільний огляд тижня</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Що вийшло цього тижня?</label>
            <textarea
              rows={2}
              value={sundayWentWell}
              onChange={(e) => {
                setSundayWentWell(e.target.value);
                setSundaySaved(false);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Що було важко?</label>
            <textarea
              rows={2}
              value={sundayHard}
              onChange={(e) => {
                setSundayHard(e.target.value);
                setSundaySaved(false);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Одна ціль на наступний тиждень
            </label>
            <textarea
              rows={2}
              value={sundayGoal}
              onChange={(e) => {
                setSundayGoal(e.target.value);
                setSundaySaved(false);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100"
            />
          </div>
        </div>
        {sundayError && <p className="text-xs font-medium text-rose-400">{sundayError}</p>}
        <div className="flex items-center gap-3">
          <button
            onClick={handleSaveSundayReview}
            className="min-h-[44px] rounded-xl bg-slate-100 px-5 text-sm font-medium text-slate-900 hover:bg-slate-200"
          >
            Зберегти огляд у нотатки
          </button>
          {sundaySaved && (
            <span className="text-xs font-medium text-emerald-400">Збережено в «Нотатки» ✓</span>
          )}
        </div>
      </div>
    </div>
  );
};
