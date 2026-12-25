'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlignLeft,
  ArrowRight,
  FileCode2,
  HeartPulse,
  Target,
  Timer,
  Trophy,
  Wind,
  Zap,
} from 'lucide-react';
import { GAME_MODE_LIST } from '@/lib/game-modes';
import { useApp } from '@/components/providers/app-provider';
import { Badge, Button, Card } from '@/components/ui/primitives';

const ICONS: Record<string, React.ReactNode> = {
  Timer: <Timer className="h-6 w-6" />,
  Zap: <Zap className="h-6 w-6" />,
  Target: <Target className="h-6 w-6" />,
  AlignLeft: <AlignLeft className="h-6 w-6" />,
  Wind: <Wind className="h-6 w-6" />,
  HeartPulse: <HeartPulse className="h-6 w-6" />,
  FileCode2: <FileCode2 className="h-6 w-6" />,
};

export default function GamesPage() {
  const { personalBests } = useApp();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-10 max-w-2xl">
        <Badge variant="violet" className="mb-3">Game Modes</Badge>
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Seven Ways to Sharpen Your Speed
        </h1>
        <p className="mt-2 text-slate-400 text-sm sm:text-base">
          Each mode features dedicated rules, scoring mechanics, personal records, and XP rewards.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {GAME_MODE_LIST.map((mode) => {
          const best = personalBests
            .filter((pb) => pb.mode === mode.id)
            .sort((a, b) => b.netWpm - a.netWpm)[0];

          const targetHref =
            mode.id === 'custom'
              ? '/practice'
              : `/typing?mode=${mode.id}${mode.supportsDuration && mode.defaultDuration ? `&duration=${mode.defaultDuration}` : ''}`;

          return (
            <Card key={mode.id} hover className="flex flex-col justify-between gap-5 p-6">
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-2xl border"
                    style={{
                      backgroundColor: `${mode.accent}1f`,
                      borderColor: `${mode.accent}45`,
                      color: mode.accent,
                    }}
                  >
                    {ICONS[mode.icon]}
                  </span>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge variant={mode.leaderboardEligible ? 'violet' : 'neutral'}>{mode.badge}</Badge>
                    {best && (
                      <span className="flex items-center gap-1 text-[11px] font-mono text-amber-300">
                        <Trophy className="h-3 w-3" />
                        PB: {best.netWpm} WPM
                      </span>
                    )}
                  </div>
                </div>

                <h2 className="text-xl font-bold text-white">{mode.name}</h2>
                <p className="text-xs font-medium text-violet-300 mt-0.5">{mode.tagline}</p>
                <p className="text-sm text-slate-400 mt-2.5 leading-relaxed">{mode.description}</p>

                <div className="mt-4 pt-4 border-t border-white/10">
                  <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold mb-2">
                    Mode Rules
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {mode.rules.map((r) => (
                      <li key={r} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1 w-1 rounded-full shrink-0" style={{ backgroundColor: mode.accent }} />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 rounded-xl bg-[#0a0a14] border border-white/5 px-3 py-2 text-[11px] font-mono text-slate-300">
                  {mode.scoringFormula}
                </div>
              </div>

              <Link href={targetHref}>
                <Button className="w-full" size="md">
                  Play {mode.shortName}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
