'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import type { DifficultyLevel, GameModeId } from '@/types';
import { GAME_MODES } from '@/lib/game-modes';
import { TypingArena } from '@/components/typing/typing-arena';
import { Skeleton } from '@/components/ui/primitives';

function TypingPageContent() {
  const params = useSearchParams();
  const modeParam = params.get('mode') as GameModeId | null;
  const durationParam = Number(params.get('duration'));
  const difficultyParam = params.get('difficulty') as DifficultyLevel | null;

  const initialMode: GameModeId =
    modeParam && modeParam in GAME_MODES ? modeParam : 'time-attack';
  const initialDuration =
    Number.isFinite(durationParam) && durationParam > 0 ? Math.min(600, Math.max(5, durationParam)) : undefined;
  const initialDifficulty: DifficultyLevel | undefined =
    difficultyParam && ['easy', 'medium', 'hard', 'code'].includes(difficultyParam)
      ? difficultyParam
      : undefined;

  return (
    <TypingArena
      key={`${initialMode}-${initialDuration ?? 'd'}-${initialDifficulty ?? 'x'}`}
      initialMode={initialMode}
      initialDuration={initialDuration}
      initialDifficulty={initialDifficulty}
    />
  );
}

export default function TypingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Typing Arena</h1>
        <p className="text-sm text-slate-400 mt-1">
          Real-time WPM, CPM, accuracy, and rhythm telemetry. Press any key to start the clock.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-[420px] w-full rounded-2xl" />}>
        <TypingPageContent />
      </Suspense>
    </div>
  );
}
