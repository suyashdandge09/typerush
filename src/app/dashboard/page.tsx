'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Keyboard,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { getDailyChallenges, getLevelFromXp } from '@/lib/gamification';
import { GAME_MODES } from '@/lib/game-modes';
import { Badge, Button, Card, EmptyState, ProgressBar, StatTile } from '@/components/ui/primitives';
import { formatDuration, formatRelativeTime } from '@/lib/utils';

export default function DashboardPage() {
  const { backendMode, isAuthenticated, profile, stats, tests, personalBests, unlockedAchievements } = useApp();

  const levelInfo = useMemo(() => getLevelFromXp(profile.xp), [profile.xp]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayTests = useMemo(
    () => tests.filter((t) => t.createdAt.slice(0, 10) === todayIso),
    [tests, todayIso]
  );
  const challenges = useMemo(() => getDailyChallenges(todayTests, todayIso), [todayTests, todayIso]);

  const trendData = useMemo(
    () =>
      [...tests]
        .slice(0, 16)
        .reverse()
        .map((t, idx) => ({
          run: `#${idx + 1}`,
          netWpm: t.netWpm,
          accuracy: t.accuracy,
        })),
    [tests]
  );

  const unlockedCount = Object.keys(unlockedAchievements).length;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge variant="violet">Level {levelInfo.level}</Badge>
            {backendMode === 'local' ? (
              <Badge variant="amber">Local Dev Storage</Badge>
            ) : !isAuthenticated ? (
              <Badge variant="blue">Guest Session</Badge>
            ) : (
              <Badge variant="green">Cloud Synced</Badge>
            )}
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Welcome back, <span className="text-violet-300">{profile.displayName}</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track your velocity, keep your streak alive, and push a new personal record today.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link href="/typing">
            <Button>
              <Keyboard className="h-4 w-4" />
              New Typing Test
            </Button>
          </Link>
          <Link href="/multiplayer">
            <Button variant="secondary">
              <Swords className="h-4 w-4 text-blue-400" />
              Race Arena
            </Button>
          </Link>
        </div>
      </div>

      {/* XP Bar Card */}
      <Card className="p-5 border-violet-500/25">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 font-mono font-bold text-white shadow-lg">
              {levelInfo.level}
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Level {levelInfo.level} Progress</p>
              <p className="text-xs text-slate-400 font-mono">
                {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to Level {levelInfo.level + 1}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-5 text-xs">
            <span className="flex items-center gap-1.5 text-amber-300 font-semibold">
              <Flame className="h-4 w-4" />
              {profile.currentStreak} day streak
            </span>
            <span className="flex items-center gap-1.5 text-violet-300 font-semibold">
              <Award className="h-4 w-4" />
              {unlockedCount} / 18 badges
            </span>
          </div>
        </div>
        <ProgressBar value={levelInfo.currentLevelXp} max={levelInfo.nextLevelXp} />
      </Card>

      {/* Core KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Personal Best"
          value={`${stats.bestNetWpm}`}
          sublabel="Top Net WPM"
          accent="text-gradient-purple"
          icon={<Trophy className="h-4 w-4 text-amber-300" />}
        />
        <StatTile
          label="Average Speed"
          value={`${stats.avgNetWpm}`}
          sublabel="Across all tests"
          accent="text-violet-300"
          icon={<Zap className="h-4 w-4" />}
        />
        <StatTile
          label="Avg Accuracy"
          value={`${stats.avgAccuracy}%`}
          sublabel={`Best: ${stats.bestAccuracy}%`}
          accent="text-emerald-400"
          icon={<Target className="h-4 w-4 text-emerald-400" />}
        />
        <StatTile
          label="Total Runs"
          value={stats.totalTests}
          sublabel={`${stats.totalWords.toLocaleString()} words typed`}
          accent="text-blue-300"
          icon={<Sparkles className="h-4 w-4 text-blue-400" />}
        />
      </div>

      {/* Trend Chart + Daily Challenges */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Recent Speed Trend</h2>
              <p className="text-xs text-slate-400">Net WPM across your latest completed runs</p>
            </div>
            <Link href="/statistics" className="text-xs text-violet-400 hover:text-violet-300">
              Full Analytics →
            </Link>
          </div>
          <div className="h-64">
            {trendData.length >= 2 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashWpm" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                  <XAxis dataKey="run" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: '#11111d',
                      border: '1px solid rgba(139,92,246,0.35)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#f8fafc',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="netWpm"
                    name="Net WPM"
                    stroke="#a855f7"
                    strokeWidth={2.5}
                    fill="url(#dashWpm)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={<Zap className="h-5 w-5" />}
                title="Complete 2+ runs to plot your trend"
                description="Your real test history powers this chart automatically—no synthetic filler data."
                action={
                  <Link href="/typing">
                    <Button size="sm">Start Typing</Button>
                  </Link>
                }
              />
            )}
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-white">Daily Challenges</h2>
              <span className="text-[11px] font-mono text-slate-400">{todayIso}</span>
            </div>
            <div className="space-y-3">
              {challenges.map((ch) => (
                <div
                  key={ch.id}
                  className="rounded-xl border border-white/5 bg-[#0b0b14] p-3"
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div>
                      <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                        {ch.completed && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                        {ch.title}
                      </p>
                      <p className="text-[11px] text-slate-400">{ch.description}</p>
                    </div>
                    <Badge variant={ch.completed ? 'green' : 'violet'}>+{ch.xpReward}</Badge>
                  </div>
                  <ProgressBar
                    value={ch.progress}
                    max={ch.targetValue}
                    colorClass={ch.completed ? 'from-emerald-500 to-teal-400' : 'from-violet-500 to-blue-500'}
                    showLabel
                  />
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Recent History + Personal Bests */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Recent Tests</h2>
            <Link href="/statistics" className="text-xs text-violet-400 hover:text-violet-300">
              View All →
            </Link>
          </div>

          {tests.length === 0 ? (
            <EmptyState
              icon={<Keyboard className="h-5 w-5" />}
              title="No typing sessions yet"
              description="Finish your first run in any mode to see live history, XP earned, and analytics."
              action={
                <Link href="/typing">
                  <Button size="sm">Launch Typing Test</Button>
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="pb-2.5">Mode</th>
                    <th className="pb-2.5">Net WPM</th>
                    <th className="pb-2.5">Accuracy</th>
                    <th className="pb-2.5">Duration</th>
                    <th className="pb-2.5">XP</th>
                    <th className="pb-2.5 text-right">When</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {tests.slice(0, 7).map((t) => (
                    <tr key={t.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5">
                        <span className="font-medium text-white">{GAME_MODES[t.mode]?.shortName ?? t.mode}</span>
                        {t.isPersonalBest && (
                          <Badge variant="amber" className="ml-2">PB</Badge>
                        )}
                      </td>
                      <td className="py-2.5 font-mono font-semibold text-violet-300">{t.netWpm}</td>
                      <td className="py-2.5 font-mono text-emerald-400">{t.accuracy}%</td>
                      <td className="py-2.5 font-mono text-slate-300">{formatDuration(t.durationSeconds)}</td>
                      <td className="py-2.5 font-mono text-amber-300">+{t.xpEarned}</td>
                      <td className="py-2.5 text-right text-xs text-slate-400">{formatRelativeTime(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Personal Records</h2>
            <Link href="/games" className="text-xs text-violet-400 hover:text-violet-300">
              Modes <ArrowRight className="inline h-3 w-3" />
            </Link>
          </div>
          {personalBests.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              Your best WPM per mode and duration will appear here automatically.
            </p>
          ) : (
            <div className="space-y-2.5">
              {personalBests
                .sort((a, b) => b.netWpm - a.netWpm)
                .slice(0, 6)
                .map((pb) => (
                  <div
                    key={`${pb.mode}-${pb.targetDurationSeconds}`}
                    className="flex items-center justify-between rounded-xl border border-white/5 bg-[#0b0b14] px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-semibold text-white">
                        {GAME_MODES[pb.mode]?.shortName ?? pb.mode}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {pb.targetDurationSeconds > 0 ? `${pb.targetDurationSeconds}s` : 'Untimed'} • {pb.accuracy}% acc
                      </p>
                    </div>
                    <span className="font-mono text-lg font-bold text-amber-300">{pb.netWpm}</span>
                  </div>
                ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
