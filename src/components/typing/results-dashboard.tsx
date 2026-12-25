'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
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
  Check,
  Flame,
  RotateCcw,
  Share2,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { GameModeId, TypingMetrics, TypingTestRecord, WpmSample } from '@/types';
import { GAME_MODES } from '@/lib/game-modes';
import { Badge, Button, Card, StatTile } from '@/components/ui/primitives';
import { formatDuration } from '@/lib/utils';

export interface ResultsDashboardProps {
  mode: GameModeId;
  metrics: TypingMetrics;
  score: number;
  xpEarned: number;
  isPersonalBest: boolean;
  samples: WpmSample[];
  keyErrors: Record<string, number>;
  previousTest?: TypingTestRecord | null;
  newlyUnlockedIds?: string[];
  saveNotice?: string | null;
  onRestart: () => void;
  onNewPassage: () => void;
}

export function ResultsDashboard({
  mode,
  metrics,
  score,
  xpEarned,
  isPersonalBest,
  samples,
  keyErrors,
  previousTest,
  newlyUnlockedIds = [],
  saveNotice,
  onRestart,
  onNewPassage,
}: ResultsDashboardProps) {
  const [copied, setCopied] = useState(false);
  const modeDef = GAME_MODES[mode];

  const wpmDelta = previousTest ? Math.round((metrics.netWpm - previousTest.netWpm) * 10) / 10 : null;
  const accDelta = previousTest ? Math.round((metrics.accuracy - previousTest.accuracy) * 10) / 10 : null;

  const weakKeys = Object.entries(keyErrors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const shareText = `TypeRush — ${modeDef.name}\n⚡ ${metrics.netWpm} Net WPM (Gross: ${metrics.grossWpm})\n🎯 ${metrics.accuracy}% Accuracy • ${metrics.consistency}% Consistency\n⏱ ${formatDuration(metrics.elapsedMs / 1000)} • Score: ${score}\nMaster Your Speed. Own Every Keystroke.`;

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      {/* Hero Summary */}
      <Card className="relative overflow-hidden border-violet-500/30 p-6 sm:p-8">
        <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge variant="violet">{modeDef.name}</Badge>
              {isPersonalBest && (
                <Badge variant="amber">
                  <Sparkles className="h-3 w-3" />
                  Personal Best
                </Badge>
              )}
              {xpEarned > 0 && (
                <Badge variant="green">
                  +{xpEarned} XP
                </Badge>
              )}
              {newlyUnlockedIds.length > 0 && (
                <Badge variant="blue">
                  <Award className="h-3 w-3" />
                  {newlyUnlockedIds.length} Achievement{newlyUnlockedIds.length > 1 ? 's' : ''}
                </Badge>
              )}
            </div>
            <div className="flex items-baseline gap-4 flex-wrap">
              <div>
                <span className="text-5xl sm:text-6xl font-extrabold font-mono text-gradient-purple">
                  {metrics.netWpm}
                </span>
                <span className="ml-2 text-lg font-medium text-slate-400">Net WPM</span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400">
                {metrics.accuracy}%
                <span className="ml-1.5 text-sm font-sans font-normal text-slate-400">accuracy</span>
              </div>
            </div>
            {saveNotice && (
              <p className="mt-2 text-xs text-amber-300/90">{saveNotice}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button onClick={onRestart} size="md">
              <RotateCcw className="h-4 w-4" />
              Retry
            </Button>
            <Button onClick={onNewPassage} variant="secondary" size="md">
              Next Run
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button onClick={() => void handleShare()} variant="outline" size="md">
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4" />}
              {copied ? 'Copied!' : 'Share'}
            </Button>
          </div>
        </div>

        {/* Comparison strip */}
        {previousTest && wpmDelta !== null && accDelta !== null && (
          <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center gap-6 text-xs text-slate-300">
            <span className="text-slate-400">vs Previous Run ({previousTest.netWpm} WPM, {previousTest.accuracy}%):</span>
            <span className={wpmDelta >= 0 ? 'flex items-center gap-1 text-emerald-400 font-semibold' : 'flex items-center gap-1 text-rose-400 font-semibold'}>
              {wpmDelta >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              {wpmDelta >= 0 ? `+${wpmDelta}` : wpmDelta} WPM
            </span>
            <span className={accDelta >= 0 ? 'flex items-center gap-1 text-emerald-400 font-semibold' : 'flex items-center gap-1 text-rose-400 font-semibold'}>
              {accDelta >= 0 ? `+${accDelta}` : accDelta}% Accuracy
            </span>
          </div>
        )}
      </Card>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatTile label="Gross WPM" value={metrics.grossWpm} sublabel="Before error penalty" tooltip="(Total chars ÷ 5) ÷ minutes" />
        <StatTile label="CPM" value={metrics.cpm} sublabel="Correct chars / min" accent="text-violet-300" />
        <StatTile label="Consistency" value={`${metrics.consistency}%`} sublabel="Rhythm stability" accent="text-blue-300" tooltip="Higher means steadier pacing across each second." />
        <StatTile label="Error Rate" value={`${metrics.errorRate}%`} sublabel={`${metrics.incorrectChars} mistakes`} accent={metrics.errorRate > 5 ? 'text-rose-400' : 'text-emerald-400'} />
        <StatTile label="Score" value={score} sublabel={`${formatDuration(metrics.elapsedMs / 1000)} • ${metrics.totalWords} words`} accent="text-amber-300" />
      </div>

      {/* Character Breakdown + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Speed &amp; Rhythm Timeline</h3>
              <p className="text-xs text-slate-400">Net vs Gross WPM sampled every second</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-violet-400" />Net WPM</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-400" />Gross WPM</span>
            </div>
          </div>

          <div className="h-60 w-full">
            {samples.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={samples} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="grossGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                  <XAxis
                    dataKey="second"
                    stroke="#64748b"
                    fontSize={11}
                    tickFormatter={(v) => `${v}s`}
                  />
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
                    dataKey="grossWpm"
                    name="Gross WPM"
                    stroke="#3b82f6"
                    strokeWidth={1.8}
                    fill="url(#grossGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="netWpm"
                    name="Net WPM"
                    stroke="#a855f7"
                    strokeWidth={2.4}
                    fill="url(#netGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Complete a slightly longer run to plot per-second telemetry.
              </div>
            )}
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-5">
          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Keystroke Breakdown</h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Correct Characters</span>
                <span className="font-mono font-semibold text-emerald-400">{metrics.correctChars}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Incorrect Keystrokes</span>
                <span className="font-mono font-semibold text-rose-400">{metrics.incorrectChars}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Uncorrected Errors</span>
                <span className="font-mono font-semibold text-amber-300">{metrics.uncorrectedErrors}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Correct Words</span>
                <span className="font-mono font-semibold text-white">
                  {metrics.correctWords} / {metrics.totalWords}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Duration</span>
                <span className="font-mono font-semibold text-white">
                  {formatDuration(metrics.elapsedMs / 1000)}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-rose-400" />
                Keys to Practice
              </span>
              <Link href="/practice" className="text-[11px] text-violet-400 hover:text-violet-300">
                Drill →
              </Link>
            </div>
            {weakKeys.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {weakKeys.map(([key, count]) => (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1 text-xs font-mono text-rose-200"
                  >
                    <span className="uppercase font-bold">{key === ' ' ? '␣' : key}</span>
                    <span className="text-rose-400/80">×{count}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-emerald-400">Clean run — zero missed keys!</p>
            )}
          </div>
        </Card>
      </div>
    </motion.div>
  );
}
