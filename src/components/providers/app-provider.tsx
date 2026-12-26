'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import {
  DEFAULT_PREFERENCES,
  type PersonalBest,
  type TypingTestRecord,
  type UserPreferences,
  type UserProfile,
  type UserStats,
} from '@/types';
import {
  clearLocalProfile,
  computeStatsFromTests,
  createGuestProfile,
  getLocalAchievementsMap,
  getLocalPersonalBests,
  getLocalProfile,
  getLocalTests,
  getStoredPreferences,
  saveLocalProfile,
  saveStoredPreferences,
} from '@/lib/local-store';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { ACHIEVEMENTS } from '@/lib/gamification';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'info' | 'achievement';
}

interface AppContextValue {
  backendMode: 'supabase' | 'local';
  isAuthenticated: boolean;
  isLoading: boolean;
  profile: UserProfile;
  stats: UserStats;
  tests: TypingTestRecord[];
  personalBests: PersonalBest[];
  unlockedAchievements: Record<string, string>;
  preferences: UserPreferences;
  updatePreferences: (partial: Partial<UserPreferences>) => Promise<void>;
  refreshData: () => Promise<void>;
  setLocalProfileAndRefresh: (profile: UserProfile) => void;
  signOut: () => Promise<void>;
  notify: (toast: Omit<ToastMessage, 'id'>) => void;
  notifyAchievements: (ids: string[]) => void;
}

const EMPTY_STATS: UserStats = {
  totalTests: 0,
  totalTimeSeconds: 0,
  totalWords: 0,
  totalCharacters: 0,
  bestNetWpm: 0,
  bestGrossWpm: 0,
  bestAccuracy: 0,
  avgNetWpm: 0,
  avgAccuracy: 0,
  avgConsistency: 0,
  racesPlayed: 0,
  racesWon: 0,
  keyErrors: {},
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const backendMode: 'supabase' | 'local' = isSupabaseConfigured() ? 'supabase' : 'local';
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(() => createGuestProfile());
  const [stats, setStats] = useState<UserStats>(EMPTY_STATS);
  const [tests, setTests] = useState<TypingTestRecord[]>([]);
  const [personalBests, setPersonalBests] = useState<PersonalBest[]>([]);
  const [unlockedAchievements, setUnlockedAchievements] = useState<Record<string, string>>({});
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const notifyAchievements = useCallback(
    (ids: string[]) => {
      for (const id of ids) {
        const ach = ACHIEVEMENTS.find((a) => a.id === id);
        if (ach) {
          notify({
            variant: 'achievement',
            title: `Achievement Unlocked: ${ach.title}`,
            description: `+${ach.xpReward} XP • ${ach.description}`,
          });
        }
      }
    },
    [notify]
  );

  const loadLocalState = useCallback(() => {
    const savedPrefs = getStoredPreferences();
    const localProf = getLocalProfile();
    const localTests = getLocalTests();
    const localPbs = getLocalPersonalBests();
    const localAch = getLocalAchievementsMap();

    setPreferences(savedPrefs);
    setTests(localTests);
    setStats(computeStatsFromTests(localTests));
    setPersonalBests(localPbs);
    setUnlockedAchievements(localAch);

    if (localProf) {
      setProfile({ ...localProf, preferences: savedPrefs });
      setIsAuthenticated(Boolean(localProf.email));
    } else {
      setProfile({ ...createGuestProfile(), preferences: savedPrefs });
      setIsAuthenticated(false);
    }
  }, []);

  const refreshData = useCallback(async () => {
    if (backendMode === 'local') {
      loadLocalState();
      setIsLoading(false);
      return;
    }

    try {
      const supabase = getSupabaseBrowserClient();
      const {
        data: { user },
      } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

      if (!user) {
        loadLocalState();
        setIsAuthenticated(false);
        setIsLoading(false);
        return;
      }

      const [profRes, statsRes, histRes, achRes] = await Promise.all([
        fetch('/api/profile'),
        fetch('/api/stats'),
        fetch('/api/tests/history?limit=100'),
        fetch('/api/achievements'),
      ]);

      if (profRes.ok) {
        const profData = await profRes.json();
        if (profData.profile) {
          setProfile(profData.profile);
          setPreferences({ ...DEFAULT_PREFERENCES, ...(profData.profile.preferences ?? {}) });
          setIsAuthenticated(true);
        }
      }
      if (statsRes.ok) {
        const sData = await statsRes.json();
        if (sData.stats) setStats(sData.stats);
        if (Array.isArray(sData.personalBests)) setPersonalBests(sData.personalBests);
      }
      if (histRes.ok) {
        const hData = await histRes.json();
        if (Array.isArray(hData.tests)) setTests(hData.tests);
      }
      if (achRes.ok) {
        const aData = await achRes.json();
        if (aData.unlocked) setUnlockedAchievements(aData.unlocked);
      }
    } catch {
      loadLocalState();
    } finally {
      setIsLoading(false);
    }
  }, [backendMode, loadLocalState]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  // Sync light/dark theme class on <html>
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const mode = preferences.theme === 'light' ? 'light' : 'dark';
    root.classList.remove('light', 'dark');
    root.classList.add(mode);
  }, [preferences.theme]);

  useEffect(() => {
    if (backendMode !== 'supabase') return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange(() => {
      void refreshData();
    });
    return () => data.subscription.unsubscribe();
  }, [backendMode, refreshData]);

  const updatePreferences = useCallback(
    async (partial: Partial<UserPreferences>) => {
      const next = { ...preferences, ...partial };
      setPreferences(next);
      saveStoredPreferences(next);
      setProfile((prev) => ({ ...prev, preferences: next }));

      if (backendMode === 'supabase' && isAuthenticated) {
        try {
          await fetch('/api/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ preferences: next }),
          });
        } catch {
          // Preferences remain cached locally
        }
      }
    },
    [backendMode, isAuthenticated, preferences]
  );

  const setLocalProfileAndRefresh = useCallback(
    (nextProfile: UserProfile) => {
      saveLocalProfile(nextProfile);
      setProfile(nextProfile);
      setIsAuthenticated(Boolean(nextProfile.email));
      void refreshData();
    },
    [refreshData]
  );

  const signOut = useCallback(async () => {
    if (backendMode === 'supabase') {
      const supabase = getSupabaseBrowserClient();
      await supabase?.auth.signOut();
    } else {
      clearLocalProfile();
    }
    setIsAuthenticated(false);
    setProfile(createGuestProfile());
    notify({ variant: 'info', title: 'Signed out', description: 'Your session has ended cleanly.' });
    await refreshData();
  }, [backendMode, notify, refreshData]);

  return (
    <MotionConfig reducedMotion={preferences.reducedMotion ? 'always' : 'user'}>
      <AppContext.Provider
        value={{
          backendMode,
          isAuthenticated,
          isLoading,
          profile,
          stats,
          tests,
          personalBests,
          unlockedAchievements,
          preferences,
          updatePreferences,
          refreshData,
          setLocalProfileAndRefresh,
          signOut,
          notify,
          notifyAchievements,
        }}
      >
        {children}

        {/* Global Toast Stack */}
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-[340px] max-w-[calc(100vw-2rem)] pointer-events-none"
        >
          <AnimatePresence>
            {toasts.map((t) => {
              const icon =
                t.variant === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                ) : t.variant === 'error' ? (
                  <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
                ) : t.variant === 'achievement' ? (
                  <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
                ) : (
                  <Info className="h-4 w-4 text-blue-400 shrink-0" />
                );

              const border =
                t.variant === 'achievement'
                  ? 'border-amber-400/40 bg-[#181420]'
                  : t.variant === 'error'
                  ? 'border-rose-500/40 bg-[#1a1019]'
                  : t.variant === 'success'
                  ? 'border-emerald-500/35 bg-[#0f1a18]'
                  : 'border-violet-500/35 bg-[#121221]';

              return (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, x: 24, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 24, scale: 0.96 }}
                  className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-3.5 py-3 shadow-2xl ${border}`}
                >
                  <div className="mt-0.5">{icon}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white">{t.title}</p>
                    {t.description && (
                      <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{t.description}</p>
                    )}
                  </div>
                  <button
                    onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                    className="text-slate-400 hover:text-white cursor-pointer"
                    aria-label="Dismiss notification"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </AppContext.Provider>
    </MotionConfig>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
