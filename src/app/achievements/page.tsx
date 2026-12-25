'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Crosshair,
  Flame,
  Gamepad2,
  Gauge,
  Lock,
  Repeat,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Waves,
  Zap,
  Crown,
} from 'lucide-react';
import type { AchievementCategory } from '@/types';
import { useApp } from '@/components/providers/app-provider';
import { evaluateAchievements, getDailyChallenges, getLevelFromXp } from '@/lib/gamification';
import { Badge, Card, ProgressBar } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

const BADGE_ICONS: Record<string, React.ReactNode> = {
  Sparkles: <Sparkles className="h-5 w-5" />,
  Gauge: <Gauge className="h-5 w-5" />,
  Zap: <Zap className="h-5 w-5" />,
  Flame: <Flame className="h-5 w-5" />,
  Rocket: <Rocket className="h-5 w-5" />,
  Crown: <Crown className="h-5 w-5" />,
  Target: <Target className="h-5 w-5" />,
  Crosshair: <Crosshair className="h-5 w-5" />,
  ShieldCheck: <ShieldCheck className="h-5 w-5" />,
  Activity: <Activity className="h-5 w-5" />,
  Waves: <Waves className="h-5 w-5" />,
  Repeat: <Repeat className="h-5 w-5" />,
  Award: <Award className="h-5 w-5" />,
  BookOpen: <BookOpen className="h-5 w-5" />,
  Calendar: <Calendar className="h-5 w-5" />,
  CalendarCheck: <CalendarCheck className="h-5 w-5" />,
  Gamepad2: <Gamepad2 className="h-5 w-5" />,
  Trophy: <Trophy className="h-5 w-5" />,
};

const RARITY_STYLES = {
  common: 'border-slate-500/30 bg-slate-500/10 text-slate-300',
  rare: 'border-blue-500/35 bg-blue-500/10 text-blue-300',
  epic: 'border-violet-500/45 bg-violet-500/15 text-violet-300',
  legendary: 'border-amber-400/50 bg-amber-500/15 text-amber-300',
};

export default function AchievementsPage() {
  const { profile, stats, tests, unlockedAchievements } = useApp();
  const [category, setCategory] = useState<'all' | AchievementCategory>('all');
  const [showOnlyUnlocked, setShowOnlyUnlocked] = useState(false);

  const levelInfo = useMemo(() => getLevelFromXp(profile.xp), [profile.xp]);

  const { states } = useMemo(
    () =>
      evaluateAchievements({
        stats,
        tests,
        longestStreak: profile.longestStreak,
        unlockedMap: unlockedAchievements,
      }),
    [profile.longestStreak, stats, tests, unlockedAchievements]
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayTests = useMemo(() => tests.filter((t) => t.createdAt.slice(0, 10) === todayIso), [tests, todayIso]);
  const challenges = useMemo(() => getDailyChallenges(todayTests, todayIso), [todayTests, todayIso]);

  const filtered = useMemo(
    () =>
      states.filter(
        (a) =>
          (category === 'all' || a.category === category) &&
          (!showOnlyUnlocked || a.unlocked)
      ),
    [category, showOnlyUnlocked, states]
  );

  const unlockedCount = states.filter((a) => a.unlocked).length;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div>
        <Badge variant="violet" className="mb-2">Gamification</Badge>
        <h1 className="text-3xl font-bold text-white tracking-tight">Achievements, XP &amp; Daily Challenges</h1>
        <p className="text-sm text-slate-400 mt-1">
          Every badge is earned strictly through verified typing performance—zero shortcuts.
        </p>
      </div>

      {/* Level & Streak Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 p-6 border-violet-500/30 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-purple-600 to-blue-500 font-mono text-2xl font-extrabold text-white shadow-lg shadow-violet-500/30">
                {levelInfo.level}
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-violet-300 font-semibold">Current Rank</p>
                <h2 className="text-2xl font-bold text-white">Level {levelInfo.level}</h2>
                <p className="text-xs text-slate-400 font-mono">
                  {profile.xp.toLocaleString()} Total XP
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="block text-2xl font-mono font-bold text-white">
                {unlockedCount} <span className="text-sm text-slate-400">/ {states.length}</span>
              </span>
              <span className="text-xs text-slate-400">Unlocked</span>
            </div>
          </div>
          <ProgressBar value={levelInfo.currentLevelXp} max={levelInfo.nextLevelXp} showLabel />
        </Card>

        <Card className="p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold">Daily Streak</p>
              <p className="text-4xl font-extrabold font-mono text-white mt-1">
                {profile.currentStreak}
                <span className="text-base font-sans font-normal text-slate-400 ml-1.5">days</span>
              </p>
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/30">
              <Flame className="h-7 w-7 text-amber-300" />
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Longest streak: <strong className="text-white font-mono">{profile.longestStreak} days</strong>
          </p>
        </Card>
      </div>

      {/* Daily Challenges */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-4">Today’s Typing Challenges</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {challenges.map((ch) => (
            <Card key={ch.id} className={cn('p-4 space-y-3', ch.completed && 'border-emerald-500/40')}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                    {ch.completed && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                    {ch.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">{ch.description}</p>
                </div>
                <Badge variant={ch.completed ? 'green' : 'amber'}>+{ch.xpReward} XP</Badge>
              </div>
              <ProgressBar
                value={ch.progress}
                max={ch.targetValue}
                colorClass={ch.completed ? 'from-emerald-500 to-teal-400' : 'from-violet-500 to-blue-500'}
                showLabel
              />
            </Card>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'speed', 'accuracy', 'consistency', 'endurance', 'streak', 'mastery', 'multiplayer'] as const).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs capitalize font-medium transition cursor-pointer',
                  category === cat
                    ? 'bg-violet-500/25 text-white border border-violet-400/50'
                    : 'text-slate-400 hover:text-white border border-white/10'
                )}
              >
                {cat}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowOnlyUnlocked((v) => !v)}
          className={cn(
            'rounded-lg px-3 py-1.5 text-xs font-medium border transition cursor-pointer',
            showOnlyUnlocked
              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
              : 'border-white/10 text-slate-400 hover:text-white'
          )}
        >
          {showOnlyUnlocked ? 'Showing Unlocked Only' : 'Show Unlocked Only'}
        </button>
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((ach) => (
          <Card
            key={ach.id}
            className={cn(
              'p-5 flex flex-col justify-between gap-4 transition',
              ach.unlocked ? 'border-violet-400/40' : 'opacity-75'
            )}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={cn(
                  'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border',
                  ach.unlocked ? RARITY_STYLES[ach.rarity] : 'border-white/10 bg-white/[0.03] text-slate-500'
                )}
              >
                {ach.unlocked ? BADGE_ICONS[ach.icon] : <Lock className="h-5 w-5" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white truncate">{ach.title}</h3>
                  <Badge variant={ach.rarity === 'legendary' ? 'amber' : ach.rarity === 'epic' ? 'violet' : ach.rarity === 'rare' ? 'blue' : 'neutral'}>
                    {ach.rarity}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400 mt-1">{ach.description}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <ProgressBar
                value={ach.progress}
                max={100}
                colorClass={ach.unlocked ? 'from-emerald-500 to-violet-400' : 'from-violet-500/60 to-blue-500/60'}
              />
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-400">
                  {ach.currentValue} / {ach.criteria.value}
                </span>
                <span className={ach.unlocked ? 'text-emerald-400 font-semibold' : 'text-amber-300'}>
                  {ach.unlocked ? 'UNLOCKED' : `+${ach.xpReward} XP`}
                </span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
