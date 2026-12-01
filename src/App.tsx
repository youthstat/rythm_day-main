import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, connectOwnerGoogleAccount } from './lib/firebase.ts';
import { APP_CONFIG } from './config/appConfig.ts';
import { apiFetch } from './lib/api.ts';
import { flushPendingCloudSave } from './lib/firestoreSync.ts';
import { hydrateLocalStoreFromCloud } from './lib/localStore.ts';
import type { DashboardResponse } from './types/app.ts';
import { AuthScreen, isUnlocked } from './components/AuthScreen.tsx';
import { TodayView } from './components/TodayView.tsx';
import { DictionaryView } from './components/DictionaryView.tsx';
import { EnglishWorkspace, type EnglishTab } from './components/EnglishWorkspace.tsx';
import { DebatesWorkspace } from './components/DebatesWorkspace.tsx';
import { SelfDevWorkspace } from './components/SelfDevWorkspace.tsx';
import { ScreenwritingWorkspace } from './components/ScreenwritingWorkspace.tsx';
import { ProgressView } from './components/ProgressView.tsx';
import { NotesView } from './components/NotesView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { OfflineIndicator } from './hooks/usePWAInstall.tsx';
import { evaluateDueReminders, type ActiveReminderAlert } from './lib/notifications.ts';
import {
  Bell,
  BookMarked,
  CalendarCheck2,
  FileText,
  Flame,
  Settings,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import type { RewardEarnedDetail } from './lib/gamification.ts';

type MainTab = 'today' | 'dictionary' | 'progress' | 'notes' | 'settings';
type SubTrack = 'english' | 'debates' | 'self_dev' | 'screenwriting' | null;

export default function App() {
  const [unlocked, setUnlocked] = useState<boolean>(() => isUnlocked());
  const [cloud, setCloud] = useState<'connecting' | 'online' | 'offline'>('connecting');
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [dashError, setDashError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<MainTab>('today');
  const [activeTrack, setActiveTrack] = useState<SubTrack>(null);
  const [englishInitialTab, setEnglishInitialTab] = useState<EnglishTab>('daily');
  const [deepLinkLessonId, setDeepLinkLessonId] = useState<number | null>(null);
  const [activeAlerts, setActiveAlerts] = useState<ActiveReminderAlert[]>([]);
  const [rewardToasts, setRewardToasts] = useState<Array<RewardEarnedDetail & { id: string }>>([]);

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  useEffect(() => {
    const onHideOrUnload = () => {
      flushPendingCloudSave();
    };
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') flushPendingCloudSave();
    };
    window.addEventListener('pagehide', onHideOrUnload);
    window.addEventListener('beforeunload', onHideOrUnload);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('pagehide', onHideOrUnload);
      window.removeEventListener('beforeunload', onHideOrUnload);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  useEffect(() => {
    const checkHash = () => {
      const m = window.location.hash.match(/lesson=(\d+)/);
      if (m) {
        setDeepLinkLessonId(Number(m[1]));
        setActiveTab('today');
        setActiveTrack('english');
        setEnglishInitialTab('weekly');
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  useEffect(() => {
    const onReward = (e: Event) => {
      const detail = (e as CustomEvent<RewardEarnedDetail>).detail;
      if (!detail) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setRewardToasts((prev) => [{ ...detail, id }, ...prev].slice(0, 3));
      window.setTimeout(() => {
        setRewardToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    };
    window.addEventListener('rytm-reward-earned', onReward);
    return () => window.removeEventListener('rytm-reward-earned', onReward);
  }, []);

  const fetchDashboard = async () => {
    setLoadingDash(true);
    setDashError(null);
    try {
      const data = await apiFetch<DashboardResponse>('/api/me');
      setDashboard(data);
    } catch (err: unknown) {
      setDashError(err instanceof Error ? err.message : 'Не вдалося завантажити дані');
    } finally {
      setLoadingDash(false);
    }
  };

  useEffect(() => {
    if (!unlocked) {
      setDashboard(null);
      return;
    }

    let cancelled = false;
    setCloud('connecting');

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (cancelled) return;
      const ownerEmail = APP_CONFIG.ownerEmail.toLowerCase();
      const userEmail = (user?.email || '').trim().toLowerCase();

      if (user && userEmail === ownerEmail) {
        try {
          await hydrateLocalStoreFromCloud(user);
          if (!cancelled) setCloud('online');
        } catch (err) {
          console.error('Failed to sync from Firestore:', err);
          if (!cancelled) setCloud('offline');
        }
      } else {
        if (!cancelled) setCloud('offline');
      }

      if (!cancelled) {
        await fetchDashboard();
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked]);

  useEffect(() => {
    if (!unlocked || !dashboard) return;
    const checkReminders = () => {
      const triggered = evaluateDueReminders(dashboard);
      if (triggered.length > 0) {
        setActiveAlerts((prev) => {
          const seen = new Set(prev.map((a) => a.id));
          const fresh = triggered.filter((a) => !seen.has(a.id));
          return fresh.length > 0 ? [...fresh, ...prev].slice(0, 4) : prev;
        });
      }
    };
    checkReminders();
    const timer = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(timer);
  }, [unlocked, dashboard]);

  const handleConnectCloud = async () => {
    if (cloud === 'connecting' || cloud === 'online') return;
    setCloud('connecting');
    setDashError(null);
    try {
      const user = await connectOwnerGoogleAccount();
      await hydrateLocalStoreFromCloud(user);
      setCloud('online');
      await fetchDashboard();
    } catch (err: unknown) {
      setCloud('offline');
      setDashError(
        err instanceof Error ? err.message : 'Не вдалося підключити хмарне сховище Firebase'
      );
    }
  };

  const navigateTab = (tab: MainTab) => {
    setActiveTab(tab);
    setActiveTrack(null);
    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname);
    }
  };

  const openTrack = (
    target: 'english' | 'debates' | 'self_dev' | 'screenwriting' | 'progress' | 'notes',
    englishTab: EnglishTab = 'daily'
  ) => {
    if (target === 'progress') {
      navigateTab('progress');
      return;
    }
    if (target === 'notes') {
      navigateTab('notes');
      return;
    }
    if (target === 'english') {
      setEnglishInitialTab(englishTab);
    }
    setActiveTab('today');
    setActiveTrack(target);
  };

  if (!unlocked) {
    return <AuthScreen onUnlock={() => setUnlocked(true)} />;
  }

  const nextActionTrack = (): 'english' | 'debates' | 'self_dev' | 'screenwriting' => {
    if (!dashboard) return 'english';
    if (!dashboard.todayPlan.englishDone) return 'english';
    if (!dashboard.todayPlan.debatesDone) return 'debates';
    if (!dashboard.todayPlan.selfDevDone) return 'self_dev';
    if (!dashboard.todayPlan.scriptDone) return 'screenwriting';
    return 'english';
  };

  const navItems: Array<{ id: MainTab; label: string; Icon: typeof CalendarCheck2 }> = [
    { id: 'today', label: 'Сьогодні', Icon: CalendarCheck2 },
    { id: 'dictionary', label: 'Словник', Icon: BookMarked },
    { id: 'progress', label: 'Прогрес', Icon: TrendingUp },
    { id: 'notes', label: 'Нотатки', Icon: FileText },
    { id: 'settings', label: 'Налаштування', Icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-12">
      {/* Desktop Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 md:h-16 max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
          <button
            onClick={() => navigateTab('today')}
            className="text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
          >
            Ритм Дня
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            {navItems.map((item) => {
              const isCurrent = activeTab === item.id && !activeTrack;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTab(item.id)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'text-emerald-400 font-semibold'
                      : 'hover:text-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {dashboard?.gamification && (
              <button
                type="button"
                onClick={() => navigateTab('progress')}
                title={`Рівень ${dashboard.gamification.level} (${dashboard.gamification.levelTitleUk}) · ${dashboard.gamification.xp} XP`}
                className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-700 hover:bg-slate-800/70 tabular-nums whitespace-nowrap shrink-0"
              >
                <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                  <Flame className="h-3.5 w-3.5" />
                  {dashboard.gamification.currentVisitStreak} дн.
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                  <Sparkles className="h-3.5 w-3.5" />
                  {dashboard.gamification.sparks}
                </span>
              </button>
            )}
            {cloud === 'offline' ? (
              <button
                type="button"
                onClick={() => void handleConnectCloud()}
                title="Підключити акаунт Firebase для збереження слів і правил у хмарі"
                className="min-h-[36px] rounded-xl border border-amber-700/70 bg-amber-950/40 px-2.5 py-1 text-xs font-medium text-amber-300 hover:bg-amber-950/70 whitespace-nowrap shrink-0"
              >
                ☁ Підключити хмару
              </button>
            ) : (
              <span
                title={
                  cloud === 'online'
                    ? 'Дані синхронізуються з Firebase'
                    : 'Перевірка підключення до Firebase…'
                }
                className={`hidden lg:inline text-xs whitespace-nowrap shrink-0 ${
                  cloud === 'online' ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                {cloud === 'online' ? '☁ синхронізовано' : '☁ …'}
              </span>
            )}
            <button
              onClick={() => openTrack(nextActionTrack())}
              className="min-h-[40px] rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              Продовжити
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeAlerts.length > 0 && (
          <div className="mb-5 space-y-2">
            {activeAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-800/80 bg-emerald-950/40 px-4 py-3 text-xs sm:text-sm"
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <Bell className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-semibold text-emerald-200">{alert.title}</p>
                    <p className="text-xs text-slate-300">{alert.body}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {alert.track && alert.track !== 'general' && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = alert.track;
                        setActiveAlerts((prev) => prev.filter((a) => a.id !== alert.id));
                        if (
                          target === 'english' ||
                          target === 'debates' ||
                          target === 'self_dev' ||
                          target === 'screenwriting'
                        ) {
                          openTrack(target);
                        }
                      }}
                      className="min-h-[34px] rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-600"
                    >
                      Відкрити
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveAlerts((prev) => prev.filter((a) => a.id !== alert.id))}
                    aria-label="Закрити нагадування"
                    className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {dashError && (
          <div className="mb-5 rounded-xl border border-rose-900 bg-rose-950/60 px-4 py-3 text-sm text-rose-200">
            {dashError}
          </div>
        )}

        {loadingDash && !dashboard ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center text-sm text-slate-400">
            Завантаження щоденного плану...
          </div>
        ) : dashboard ? (
          <>
            {activeTab === 'today' && !activeTrack && (
              <TodayView
                dashboard={dashboard}
                onOpenTrack={openTrack}
                onRefresh={fetchDashboard}
              />
            )}

            {activeTab === 'today' && activeTrack === 'english' && (
              <EnglishWorkspace
                dashboard={dashboard}
                initialLessonId={deepLinkLessonId}
                initialTab={englishInitialTab}
                onBack={() => setActiveTrack(null)}
                onRefresh={fetchDashboard}
              />
            )}

            {activeTab === 'today' && activeTrack === 'debates' && (
              <DebatesWorkspace
                dashboard={dashboard}
                onBack={() => setActiveTrack(null)}
                onRefresh={fetchDashboard}
              />
            )}

            {activeTab === 'today' && activeTrack === 'self_dev' && (
              <SelfDevWorkspace
                dashboard={dashboard}
                onBack={() => setActiveTrack(null)}
                onRefresh={fetchDashboard}
              />
            )}

            {activeTab === 'today' && activeTrack === 'screenwriting' && (
              <ScreenwritingWorkspace
                dashboard={dashboard}
                onBack={() => setActiveTrack(null)}
                onRefresh={fetchDashboard}
              />
            )}

            {activeTab === 'dictionary' && (
              <DictionaryView
                accent={dashboard.user.accent}
                onWordsChanged={fetchDashboard}
              />
            )}

            {activeTab === 'progress' && (
              <ProgressView dashboard={dashboard} onRefresh={fetchDashboard} />
            )}

            {activeTab === 'notes' && <NotesView />}

            {activeTab === 'settings' && (
              <SettingsView
                dashboard={dashboard}
                onRefresh={fetchDashboard}
                onSignOut={() => {
                  setUnlocked(false);
                  setDashboard(null);
                }}
              />
            )}
          </>
        ) : null}
      </main>

      {/* Mobile Bottom 5-Tab Navigation Bar */}
      <nav
        aria-label="Головне меню"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-800 bg-slate-900/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.Icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigateTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium tracking-tight transition-colors ${
                  isActive ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-full px-1">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Reward Earned Toasts */}
      {rewardToasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none md:bottom-6"
        >
          {rewardToasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-start justify-between gap-3 rounded-xl border border-emerald-700/80 bg-slate-900/95 px-4 py-3 backdrop-blur-md"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Sparkles className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-100 truncate">
                    {toast.titleUk}
                  </p>
                  <p className="text-xs font-bold text-emerald-400 tabular-nums mt-0.5">
                    +{toast.xp} XP · +{toast.sparks} іскор
                  </p>
                  {toast.badgeTitleUk && (
                    <p className="text-[11px] text-amber-300 mt-0.5">
                      Нова відзнака: {toast.badgeTitleUk}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRewardToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                aria-label="Закрити сповіщення про нагороду"
                className="text-slate-400 hover:text-slate-100 shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
