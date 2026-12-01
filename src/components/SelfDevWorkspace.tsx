import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.ts';
import type {
  DashboardResponse,
  SelfDevEntryItem,
  TedRecommendationItem,
} from '../types/app.ts';
import { QuickTaskModal } from './QuickAddModals.tsx';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  Link2,
  Plus,
  RefreshCw,
  Sparkles,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';

interface SelfDevWorkspaceProps {
  dashboard: DashboardResponse;
  onBack: () => void;
  onRefresh: () => void;
}

const TED_CATEGORIES: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'Популярне на TED' },
  { id: 'we-humans', label: 'Психологія та люди' },
  { id: 'arts-design', label: 'Творчість і мистецтво' },
  { id: 'business', label: 'Робота й лідерство' },
  { id: 'science', label: 'Наука' },
  { id: 'popular', label: 'Топ-виступи TED' },
];

export const SelfDevWorkspace: React.FC<SelfDevWorkspaceProps> = ({
  dashboard,
  onBack,
  onRefresh,
}) => {
  const [entries, setEntries] = useState<SelfDevEntryItem[]>([]);
  const [noteText, setNoteText] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [selectedTedSource, setSelectedTedSource] = useState<{
    title: string;
    url: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);

  // TED.com recommendations state
  const [tedCategory, setTedCategory] = useState<string>('all');
  const [tedItems, setTedItems] = useState<TedRecommendationItem[]>([]);
  const [tedLoading, setTedLoading] = useState<boolean>(true);
  const [tedError, setTedError] = useState<string | null>(null);

  const loadEntries = async () => {
    const res = await apiFetch<SelfDevEntryItem[]>('/api/self-dev');
    setEntries(res);
  };

  const loadTedRecommendations = async (category: string, forceRefresh = false) => {
    setTedLoading(true);
    setTedError(null);
    try {
      const qs = forceRefresh ? `&refresh=1` : '';
      const res = await apiFetch<{
        category: string;
        source: 'live' | 'fallback';
        items: TedRecommendationItem[];
      }>(`/api/ted/recommendations?category=${encodeURIComponent(category)}${qs}`);
      setTedItems(res.items || []);
    } catch (err: unknown) {
      setTedError(
        err instanceof Error ? err.message : 'Не вдалося завантажити добірку з TED.com'
      );
    } finally {
      setTedLoading(false);
    }
  };

  useEffect(() => {
    void loadEntries();
  }, []);

  useEffect(() => {
    void loadTedRecommendations(tedCategory);
  }, [tedCategory]);

  const handleToggleDone = async () => {
    setToggling(true);
    setFeedback(null);
    try {
      await apiFetch('/api/self-dev/toggle', {
        method: 'POST',
        body: JSON.stringify({ done: !dashboard.todayPlan.selfDevDone }),
      });
      onRefresh();
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Не вдалося оновити відмітку дня');
    } finally {
      setToggling(false);
    }
  };

  const handlePickTedForNote = (item: TedRecommendationItem) => {
    const displayTitle = item.titleUk || item.title;
    setSelectedTedSource({ title: displayTitle, url: item.url });
    setNoteTitle(`TED: ${displayTitle}`);
    setFeedback(null);
    const el = document.getElementById('self-dev-note-input');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      (el as HTMLTextAreaElement).focus();
    }
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      await apiFetch('/api/self-dev', {
        method: 'POST',
        body: JSON.stringify({
          date: dashboard.today,
          title: noteTitle.trim() || 'Щось нове',
          category: selectedTedSource ? 'TED.com' : 'щось нове',
          insight: noteText.trim(),
          sourceRef: selectedTedSource?.url || null,
        }),
      });
      setNoteText('');
      setNoteTitle('');
      setSelectedTedSource(null);
      setFeedback('Нотатку збережено і день «Щось нове» позначено виконаним ✓');
      await loadEntries();
      onRefresh();
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Помилка збереження');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await apiFetch(`/api/self-dev/${id}`, { method: 'DELETE' });
    await loadEntries();
    onRefresh();
  };

  const doneToday = dashboard.todayPlan.selfDevDone;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            aria-label="Назад"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50">
              Щось нове · Ідеї та TED.com
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {doneToday ? 'Сьогодні виконано ✓' : 'У плані на сьогодні'} · Нотаток за день:{' '}
              {dashboard.todaySelfDevCount}
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowTaskModal(true)}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800"
        >
          <Plus className="h-4 w-4" />
          Додати завдання
        </button>
      </div>

      {/* One-tap daily check-in */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <Sparkles className="h-5 w-5 text-emerald-700 dark:text-emerald-400 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Щоденна відмітка
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Прочитай популярну статтю на TED.com нижче, залиш власний інсайт або просто познач день виконаним.
            </p>
          </div>
        </div>
        <button
          onClick={handleToggleDone}
          disabled={toggling}
          className={`min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            doneToday
              ? 'bg-emerald-700 text-white hover:bg-emerald-800'
              : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200'
          }`}
        >
          {doneToday ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Виконано сьогодні ✓ (зняти)
            </>
          ) : (
            <>
              <Circle className="h-4 w-4" />
              Позначити: сьогодні було щось нове
            </>
          )}
        </button>
      </div>

      {/* TED.com Popular Articles & Talks Recommendations */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <BookOpen className="h-5 w-5 text-rose-500 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Популярні статті та ідеї з TED.com
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Свіжі матеріали й найпопулярніші теми прямо з{' '}
                <a
                  href="https://www.ted.com/ideas"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 dark:text-emerald-400 underline hover:opacity-80"
                >
                  ted.com
                </a>{' '}
                із прямим переходом для читання.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadTedRecommendations(tedCategory, true)}
            disabled={tedLoading}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${tedLoading ? 'animate-spin' : ''}`} />
            Оновити з TED
          </button>
        </div>

        {/* Category filter tabs */}
        <div className="flex flex-wrap gap-1.5">
          {TED_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setTedCategory(cat.id)}
              className={`min-h-[36px] rounded-xl px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tedCategory === cat.id
                  ? 'bg-emerald-700 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {tedError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300 flex items-center justify-between gap-3">
            <span>{tedError}</span>
            <button
              type="button"
              onClick={() => void loadTedRecommendations(tedCategory, true)}
              className="font-semibold underline shrink-0"
            >
              Спробувати ще
            </button>
          </div>
        )}

        {tedLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-2"
              >
                <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : tedItems.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            У цій категорії поки немає матеріалів. Спробуй іншу вкладку або натисни «Оновити з TED».
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {tedItems.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/70 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      {item.kind === 'talk' ? 'Виступ TED' : 'Стаття TED Ideas'} · {item.categoryLabel}
                    </span>
                    <span>
                      {item.viewsCount
                        ? `${Math.round(item.viewsCount / 1000)} тис. переглядів`
                        : item.publishedAt || ''}
                      {item.durationMin ? ` · ${item.durationMin} хв` : ''}
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {item.titleUk || item.title}
                  </h3>

                  {item.titleUk && item.titleUk !== item.title && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.title}</p>
                  )}

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.summaryUk}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                    {item.author}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePickTedForNote(item)}
                      className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <StickyNote className="h-3.5 w-3.5" />
                      Занотувати інсайт
                    </button>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-600"
                    >
                      Читати на TED
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSaveNote}
          className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <StickyNote className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Записати інсайт дня
              </h2>
            </div>
          </div>

          {selectedTedSource && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200 flex items-center justify-between gap-2">
              <div className="min-w-0 flex items-center gap-2">
                <Link2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate font-medium">Джерело TED: {selectedTedSource.title}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedTedSource(null);
                  setNoteTitle('');
                }}
                className="p-1 hover:opacity-70 shrink-0"
                aria-label="Прибрати прив'язку до TED"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Тема або назва матеріалу (за бажанням)
            </label>
            <input
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Напр.: Стаття TED про увагу та потік..."
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Головна думка, відкриття чи що беру в життя *
            </label>
            <textarea
              id="self-dev-note-input"
              rows={5}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Запиши головний інсайт після прочитаної статті чи спостереження дня..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {feedback && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{feedback}</p>
          )}

          <button
            type="submit"
            disabled={saving || !noteText.trim()}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <CheckCircle2 className="h-4 w-4" />
            {saving ? 'Збереження...' : 'Зберегти нотатку'}
          </button>
        </form>

        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Мої нотатки ({entries.length})
          </h2>
          {entries.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Нотаток поки немає. Обери статтю з TED вище або додай власну думку.
            </p>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {entry.date}
                      </p>
                      {entry.title && entry.title !== 'Щось нове' && (
                        <h3 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                          {entry.title}
                        </h3>
                      )}
                    </div>
                    <button
                      onClick={() => handleDelete(entry.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-500 shrink-0"
                      aria-label="Видалити нотатку"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                    {entry.insight}
                  </p>
                  {entry.sourceRef && entry.sourceRef.startsWith('http') && (
                    <a
                      href={entry.sourceRef}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      Відкрити статтю на TED.com
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {showTaskModal && (
        <QuickTaskModal
          defaultDate={dashboard.today}
          defaultTrack="self_dev"
          onClose={() => setShowTaskModal(false)}
          onSaved={onRefresh}
        />
      )}
    </div>
  );
};
