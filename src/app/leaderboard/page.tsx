'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Crown, Database, Medal, RefreshCw, ShieldCheck, Trophy } from 'lucide-react';
import type { GameModeId, LeaderboardEntry, LeaderboardPeriod } from '@/types';
import { GAME_MODES } from '@/lib/game-modes';
import { useApp } from '@/components/providers/app-provider';
import { Badge, Button, Card, EmptyState, Skeleton } from '@/components/ui/primitives';
import { cn, formatRelativeTime, getInitials } from '@/lib/utils';

const PERIODS: Array<{ id: LeaderboardPeriod; label: string }> = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'all_time', label: 'All-Time' },
];

export default function LeaderboardPage() {
  const { backendMode, profile, personalBests } = useApp();
  const [period, setPeriod] = useState<LeaderboardPeriod>('all_time');
  const [mode, setMode] = useState<'all' | GameModeId>('all');
  const [duration, setDuration] = useState<'all' | '15' | '30' | '60' | '120'>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBoard = async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ period, limit: '50' });
      if (mode !== 'all') qs.set('mode', mode);
      if (duration !== 'all') qs.set('duration', duration);
      const res = await fetch(`/api/leaderboard?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Failed to load leaderboard.');
        setEntries([]);
      } else {
        setEntries(data.entries ?? []);
        setMessage(data.message ?? null);
      }
    } catch {
      setError('Unable to reach leaderboard service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, mode, duration]);

  const topLocalPb = [...personalBests].sort((a, b) => b.netWpm - a.netWpm)[0];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="amber">
              <Trophy className="h-3 w-3" />
              Global Rankings
            </Badge>
            <Badge variant={backendMode === 'supabase' ? 'green' : 'neutral'}>
              {backendMode === 'supabase' ? 'Live Database' : 'Cloud Setup Required'}
            </Badge>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Leaderboard</h1>
          <p className="text-sm text-slate-400 mt-1">
            Server-validated scores ranked fairly across players. No fake entries—ever.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={() => void loadBoard()} disabled={loading}>
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer',
                period === p.id
                  ? 'bg-violet-500 text-white font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by mode"
            value={mode}
            onChange={(e) => setMode(e.target.value as 'all' | GameModeId)}
            className="rounded-lg border border-violet-500/25 bg-[#0b0b14] px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-violet-400"
          >
            <option value="all">All Ranked Modes</option>
            <option value="time-attack">Time Attack</option>
            <option value="word-rush">Word Rush</option>
            <option value="accuracy">Accuracy Challenge</option>
            <option value="paragraph">Paragraph Challenge</option>
            <option value="survival">Survival Mode</option>
          </select>

          <select
            aria-label="Filter by duration"
            value={duration}
            onChange={(e) => setDuration(e.target.value as 'all' | '15' | '30' | '60' | '120')}
            className="rounded-lg border border-violet-500/25 bg-[#0b0b14] px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-violet-400"
          >
            <option value="all">Any Duration</option>
            <option value="15">15s</option>
            <option value="30">30s</option>
            <option value="60">60s</option>
            <option value="120">120s</option>
          </select>
        </div>
      </Card>

      {/* Local-mode honest banner + user's own local PB reference */}
      {backendMode === 'local' && (
        <Card className="border-amber-500/30 bg-amber-500/[0.05] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-amber-200">
                Global Leaderboard Runs in Supabase Mode
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                {message ??
                  'TypeRush never fabricates fake global players. Once you add your Supabase credentials to .env.local and run the SQL migrations, verified global rankings will appear right here.'}
              </p>
            </div>
          </div>
          {topLocalPb && (
            <div className="rounded-xl border border-amber-400/25 bg-[#0e0e18] px-4 py-2.5 shrink-0">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400">Your Local Best</span>
              <span className="font-mono text-lg font-bold text-amber-300">{topLocalPb.netWpm} WPM</span>
              <span className="block text-[11px] text-slate-400">{topLocalPb.accuracy}% acc • local only</span>
            </div>
          )}
        </Card>
      )}

      {/* Results Table */}
      <Card className="p-5">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={<ShieldCheck className="h-5 w-5 text-rose-400" />}
            title="Could not load rankings"
            description={error}
            action={<Button size="sm" onClick={() => void loadBoard()}>Try Again</Button>}
          />
        ) : entries.length === 0 ? (
          <EmptyState
            icon={<Trophy className="h-6 w-6" />}
            title={backendMode === 'local' ? 'No shared scores in local mode' : 'No ranked scores yet for this filter'}
            description={
              backendMode === 'local'
                ? 'Your personal records stay safely in your browser until you connect Supabase PostgreSQL.'
                : 'Be the first player to post a verified score in this bracket!'
            }
            action={
              <Link href="/typing">
                <Button size="sm">Run a Ranked Test</Button>
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="pb-3 pl-2">Rank</th>
                  <th className="pb-3">Player</th>
                  <th className="pb-3">Net WPM</th>
                  <th className="pb-3">Accuracy</th>
                  <th className="pb-3">Consistency</th>
                  <th className="pb-3">Mode</th>
                  <th className="pb-3 text-right pr-2">Achieved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {entries.map((entry) => {
                  const isMe = entry.userId === profile.id;
                  return (
                    <tr
                      key={`${entry.userId}-${entry.rank}`}
                      className={cn(
                        'transition hover:bg-white/[0.03]',
                        isMe && 'bg-violet-500/10'
                      )}
                    >
                      <td className="py-3 pl-2 font-mono font-bold">
                        {entry.rank === 1 ? (
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <Crown className="h-4 w-4" /> #1
                          </span>
                        ) : entry.rank === 2 ? (
                          <span className="inline-flex items-center gap-1 text-slate-200">
                            <Medal className="h-4 w-4" /> #2
                          </span>
                        ) : entry.rank === 3 ? (
                          <span className="inline-flex items-center gap-1 text-orange-300">
                            <Medal className="h-4 w-4" /> #3
                          </span>
                        ) : (
                          <span className="text-slate-400">#{entry.rank}</span>
                        )}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
                            style={{ backgroundColor: entry.avatarColor }}
                          >
                            {getInitials(entry.displayName)}
                          </span>
                          <div>
                            <p className="font-semibold text-white">
                              {entry.displayName}
                              {isMe && <Badge variant="violet" className="ml-2">You</Badge>}
                            </p>
                            <p className="text-[11px] text-slate-400">@{entry.username} • LVL {entry.level}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 font-mono text-base font-bold text-violet-300">{entry.netWpm}</td>
                      <td className="py-3 font-mono text-emerald-400">{entry.accuracy}%</td>
                      <td className="py-3 font-mono text-blue-300">{entry.consistency}%</td>
                      <td className="py-3 text-xs text-slate-300">
                        {GAME_MODES[entry.mode]?.shortName ?? entry.mode}
                        {entry.targetDurationSeconds > 0 ? ` (${entry.targetDurationSeconds}s)` : ''}
                      </td>
                      <td className="py-3 pr-2 text-right text-xs text-slate-400">
                        {formatRelativeTime(entry.achievedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
