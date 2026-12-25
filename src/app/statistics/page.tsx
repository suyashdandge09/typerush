'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, BarChart3, Flame, Keyboard, Target, Zap } from 'lucide-react';
import type { GameModeId } from '@/types';
import { GAME_MODES, GAME_MODE_LIST } from '@/lib/game-modes';
import { useApp } from '@/components/providers/app-provider';
import { Badge, Button, Card, EmptyState, StatTile } from '@/components/ui/primitives';
import { cn, formatDuration, formatRelativeTime } from '@/lib/utils';

export default function StatisticsPage() {
  const { stats, tests } = useApp();
  const [modeFilter, setModeFilter] = useState<'all' | GameModeId>('all');

  const filtered = useMemo(
    () => (modeFilter === 'all' ? tests : tests.filter((t) => t.mode === modeFilter)),
    [modeFilter, tests]
  );

  const timelineData = useMemo(
    () =>
      [...filtered]
        .slice(0, 30)
        .reverse()
        .map((t, i) => ({
          idx: `#${i + 1}`,
          netWpm: t.netWpm,
          grossWpm: t.grossWpm,
          accuracy: t.accuracy,
          consistency: t.consistency,
        })),
    [filtered]
  );

  const modeBreakdown = useMemo(() => {
    const map = new Map<GameModeId, { count: number; totalWpm: number; bestWpm: number }>();
    for (const t of tests) {
      const cur = map.get(t.mode) ?? { count: 0, totalWpm: 0, bestWpm: 0 };
      cur.count++;
      cur.totalWpm += t.netWpm;
      cur.bestWpm = Math.max(cur.bestWpm, t.netWpm);
      map.set(t.mode, cur);
    }
    return GAME_MODE_LIST.filter((m) => map.has(m.id)).map((m) => {
      const d = map.get(m.id)!;
      return {
        mode: m.shortName,
        avgWpm: Math.round((d.totalWpm / d.count) * 10) / 10,
        bestWpm: d.bestWpm,
        runs: d.count,
      };
    });
  }, [tests]);

  const weakKeys = useMemo(
    () =>
      Object.entries(stats.keyErrors)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 14),
    [stats.keyErrors]
  );

  const maxErr = weakKeys[0]?.[1] ?? 1;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Badge variant="blue" className="mb-2">Performance Analytics</Badge>
          <h1 className="text-3xl font-bold text-white tracking-tight">Speed &amp; Accuracy Intelligence</h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect progression curves, consistency stability, mode strengths, and high-friction keys.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setModeFilter('all')}
            className={cn(
              'rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer',
              modeFilter === 'all'
                ? 'bg-violet-500/25 text-white border border-violet-400/50'
                : 'text-slate-400 hover:text-white border border-white/10'
            )}
          >
            All Modes
          </button>
          {GAME_MODE_LIST.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeFilter(m.id)}
              className={cn(
                'rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer',
                modeFilter === m.id
                  ? 'bg-violet-500/25 text-white border border-violet-400/50'
                  : 'text-slate-400 hover:text-white border border-white/10'
              )}
            >
              {m.shortName}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Best Net WPM" value={stats.bestNetWpm} sublabel={`Gross peak: ${stats.bestGrossWpm}`} accent="text-gradient-purple" icon={<Zap className="h-4 w-4" />} />
        <StatTile label="Avg Net WPM" value={stats.avgNetWpm} sublabel={`${stats.totalTests} completed tests`} accent="text-violet-300" icon={<BarChart3 className="h-4 w-4" />} />
        <StatTile label="Avg Accuracy" value={`${stats.avgAccuracy}%`} sublabel={`Peak: ${stats.bestAccuracy}%`} accent="text-emerald-400" icon={<Target className="h-4 w-4 text-emerald-400" />} />
        <StatTile label="Avg Consistency" value={`${stats.avgConsistency}%`} sublabel={`Total time: ${formatDuration(stats.totalTimeSeconds)}`} accent="text-blue-300" icon={<Activity className="h-4 w-4 text-blue-400" />} />
      </div>

      {tests.length === 0 ? (
        <EmptyState
          icon={<Keyboard className="h-6 w-6" />}
          title="No analytics data yet"
          description="Complete at least one typing test to unlock performance charts, consistency graphs, and weak-key diagnostics."
          action={
            <Link href="/typing">
              <Button>Run Your First Test</Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <h2 className="text-base font-semibold text-white mb-1">WPM Progression</h2>
              <p className="text-xs text-slate-400 mb-4">Net vs Gross WPM over your last {timelineData.length} runs</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timelineData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                    <XAxis dataKey="idx" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: '#11111d', border: '1px solid rgba(139,92,246,0.35)', borderRadius: '10px', fontSize: '12px' }}
                    />
                    <Line type="monotone" dataKey="grossWpm" name="Gross WPM" stroke="#3b82f6" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="netWpm" name="Net WPM" stroke="#a855f7" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-base font-semibold text-white mb-1">Accuracy &amp; Consistency</h2>
              <p className="text-xs text-slate-400 mb-4">Percentage stability across runs</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timelineData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                    <XAxis dataKey="idx" stroke="#64748b" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} />
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: '#11111d', border: '1px solid rgba(139,92,246,0.35)', borderRadius: '10px', fontSize: '12px' }}
                    />
                    <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#22c55e" strokeWidth={2.2} dot={{ r: 2.5 }} />
                    <Line type="monotone" dataKey="consistency" name="Consistency %" stroke="#38bdf8" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card className="lg:col-span-2 p-5">
              <h2 className="text-base font-semibold text-white mb-1">Mode Breakdown</h2>
              <p className="text-xs text-slate-400 mb-4">Average vs Peak Net WPM per game mode</p>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={modeBreakdown} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                    <XAxis dataKey="mode" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: '#11111d', border: '1px solid rgba(139,92,246,0.35)', borderRadius: '10px', fontSize: '12px' }}
                    />
                    <Bar dataKey="avgWpm" name="Avg WPM" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="bestWpm" name="Best WPM" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-white flex items-center gap-2 mb-1">
                  <Flame className="h-4 w-4 text-rose-400" />
                  Error Key Heatmap
                </h2>
                <p className="text-xs text-slate-400 mb-4">Most frequently mistyped characters</p>
                {weakKeys.length === 0 ? (
                  <p className="text-xs text-emerald-400 py-6 text-center">Zero errors tracked so far!</p>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 gap-2">
                    {weakKeys.map(([key, count]) => {
                      const intensity = Math.max(0.2, count / maxErr);
                      return (
                        <div
                          key={key}
                          className="rounded-lg border px-2 py-2 text-center font-mono"
                          style={{
                            borderColor: `rgba(244,63,94,${0.25 + intensity * 0.6})`,
                            backgroundColor: `rgba(244,63,94,${0.08 + intensity * 0.25})`,
                          }}
                        >
                          <div className="text-sm font-bold text-white uppercase">{key === ' ' ? '␣' : key}</div>
                          <div className="text-[10px] text-rose-200">{count} miss</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <Link href="/practice">
                <Button variant="secondary" size="sm" className="w-full">
                  Launch Weak-Key Drill →
                </Button>
              </Link>
            </Card>
          </div>

          {/* Full History Table */}
          <Card className="p-5">
            <h2 className="text-base font-semibold text-white mb-4">Test History ({filtered.length})</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="pb-2.5">Mode</th>
                    <th className="pb-2.5">Difficulty</th>
                    <th className="pb-2.5">Net WPM</th>
                    <th className="pb-2.5">Gross WPM</th>
                    <th className="pb-2.5">Accuracy</th>
                    <th className="pb-2.5">Consistency</th>
                    <th className="pb-2.5">Duration</th>
                    <th className="pb-2.5">Score</th>
                    <th className="pb-2.5 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.slice(0, 50).map((t) => (
                    <tr key={t.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 font-medium text-white">
                        {GAME_MODES[t.mode]?.shortName ?? t.mode}
                        {t.isPersonalBest && <Badge variant="amber" className="ml-2">PB</Badge>}
                      </td>
                      <td className="py-2.5 capitalize text-slate-400">{t.difficulty}</td>
                      <td className="py-2.5 font-mono font-semibold text-violet-300">{t.netWpm}</td>
                      <td className="py-2.5 font-mono text-slate-300">{t.grossWpm}</td>
                      <td className="py-2.5 font-mono text-emerald-400">{t.accuracy}%</td>
                      <td className="py-2.5 font-mono text-blue-300">{t.consistency}%</td>
                      <td className="py-2.5 font-mono text-slate-300">{formatDuration(t.durationSeconds)}</td>
                      <td className="py-2.5 font-mono text-amber-300">{t.score}</td>
                      <td className="py-2.5 text-right text-xs text-slate-400">{formatRelativeTime(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
