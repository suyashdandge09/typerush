'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BarChart3,
  Keyboard,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
  Zap,
  Timer,
  Target,
  AlignLeft,
  Wind,
  HeartPulse,
  FileCode2,
} from 'lucide-react';
import { GAME_MODE_LIST } from '@/lib/game-modes';
import {
  calculateAccuracy,
  calculateNetWpm,
  diffTypedInput,
  evaluateTypedText,
  isPrintableTypingKey,
} from '@/lib/typing-engine';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

const DEMO_TEXT = 'Master your speed and own every keystroke with calm focus and sharp precision.';

const MODE_ICONS: Record<string, React.ReactNode> = {
  Timer: <Timer className="h-5 w-5" />,
  Zap: <Zap className="h-5 w-5" />,
  Target: <Target className="h-5 w-5" />,
  AlignLeft: <AlignLeft className="h-5 w-5" />,
  Wind: <Wind className="h-5 w-5" />,
  HeartPulse: <HeartPulse className="h-5 w-5" />,
  FileCode2: <FileCode2 className="h-5 w-5" />,
};

export default function LandingPage() {
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [keystrokes, setKeystrokes] = useState(0);
  const [correctKeys, setCorrectKeys] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const elapsedMs = startedAt ? (finishedAt ?? Date.now()) - startedAt : 0;
  const evaluated = useMemo(() => evaluateTypedText(DEMO_TEXT, typed), [typed]);
  const wpm = startedAt ? calculateNetWpm(typed.length, evaluated.uncorrectedErrors, Math.max(500, elapsedMs)) : 0;
  const acc = calculateAccuracy(correctKeys, keystrokes);

  const applyDemoInsert = (inserted: string) => {
    if (!inserted || finishedAt) return;
    const now = Date.now();
    if (!startedAt) setStartedAt(now);
    let nextTyped = typed;
    let addedKeys = 0;
    let addedCorrect = 0;
    for (const rawCh of inserted) {
      if (nextTyped.length >= DEMO_TEXT.length) break;
      const ch = rawCh === '\n' ? ' ' : rawCh;
      if (ch === DEMO_TEXT[nextTyped.length]) addedCorrect++;
      addedKeys++;
      nextTyped += ch;
    }
    if (addedKeys === 0) return;
    setTyped(nextTyped);
    setKeystrokes((k) => k + addedKeys);
    if (addedCorrect > 0) setCorrectKeys((c) => c + addedCorrect);
    if (nextTyped.length >= DEMO_TEXT.length) setFinishedAt(now);
  };

  const handleDemoKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      setTyped((p) => p.slice(0, -1));
      return;
    }
    if (!isPrintableTypingKey({ key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, isComposing: e.nativeEvent.isComposing }) || finishedAt) return;
    e.preventDefault();
    applyDemoInsert(e.key === 'Enter' ? ' ' : e.key);
  };

  // Handles Android/iOS soft keyboards where keydown sends "Unidentified"
  const handleDemoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (finishedAt) return;
    const diff = diffTypedInput(typed, e.target.value, DEMO_TEXT.length);
    if (diff.kind === 'noop') return;
    if (diff.kind === 'delete') {
      setTyped(diff.nextValue);
      return;
    }
    if (diff.kind === 'insert') {
      applyDemoInsert(diff.inserted);
      return;
    }
    setTyped(diff.nextValue);
    setKeystrokes((k) => k + diff.inserted.length);
    let ok = 0;
    for (let i = 0; i < diff.inserted.length; i++) {
      if (diff.inserted[i] === DEMO_TEXT[diff.startIndex + i]) ok++;
    }
    if (ok > 0) setCorrectKeys((c) => c + ok);
    if (diff.nextValue.length >= DEMO_TEXT.length) setFinishedAt(Date.now());
  };

  const resetDemo = () => {
    setTyped('');
    setStartedAt(null);
    setFinishedAt(null);
    setKeystrokes(0);
    setCorrectKeys(0);
    inputRef.current?.focus();
  };

  return (
    <div className="bg-grid-pattern">
      {/* HERO */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[420px] w-[760px] rounded-full bg-violet-600/20 blur-[120px]" />

        <div className="mx-auto max-w-6xl px-4 sm:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="text-center max-w-3xl mx-auto"
          >
            <Badge variant="violet" className="mb-5 px-3.5 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Next-Generation Typing Arena
            </Badge>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08] text-white">
              Master Your Speed.
              <br />
              <span className="text-gradient-purple">Own Every Keystroke.</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300/90 max-w-2xl mx-auto leading-relaxed">
              TypeRush blends a precision typing engine, 7 competitive game modes, real-time analytics,
              an interactive QWERTY keyboard, XP progression, and live multiplayer races into one focused dark arena.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/typing">
                <Button size="lg" className="glow-violet">
                  <Keyboard className="h-5 w-5" />
                  Launch Typing Test
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/multiplayer">
                <Button size="lg" variant="secondary">
                  <Swords className="h-5 w-5 text-blue-400" />
                  Enter Multiplayer Arena
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Interactive Live Preview Box */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
            className="mt-14 max-w-4xl mx-auto"
          >
            <Card
              className="relative p-5 sm:p-7 border-violet-500/30 cursor-text overflow-hidden"
              onClick={() => inputRef.current?.focus()}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  Try it right here — click and start typing
                </div>
                <div className="flex items-center gap-4 font-mono text-xs">
                  <span className="text-violet-300 font-semibold">{wpm} WPM</span>
                  <span className="text-emerald-400 font-semibold">{acc}% ACC</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      resetDemo();
                    }}
                    className="relative z-20 text-slate-400 hover:text-white underline cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <input
                ref={inputRef}
                aria-label="Quick demo typing test"
                value={typed}
                onChange={handleDemoChange}
                onKeyDown={handleDemoKeyDown}
                inputMode="text"
                enterKeyHint="done"
                autoCapitalize="none"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="absolute inset-0 z-[5] h-full w-full opacity-0 text-[16px] cursor-text"
              />

              <p className="font-mono text-lg sm:text-2xl leading-relaxed tracking-wide select-none pointer-events-none">
                {DEMO_TEXT.split('').map((char, idx) => {
                  const st = evaluated.statuses[idx];
                  return (
                    <span
                      key={idx}
                      className={cn(
                        st === 'correct' && 'text-white',
                        st === 'incorrect' && 'bg-rose-500/25 text-rose-300 underline',
                        st === 'current' && 'relative text-violet-200',
                        st === 'untyped' && 'text-slate-500'
                      )}
                    >
                      {st === 'current' && (
                        <span className="caret-blink absolute -left-[1px] top-[12%] h-[76%] w-[2px] rounded-full bg-violet-400" />
                      )}
                      {char}
                    </span>
                  );
                })}
              </p>

              {finishedAt && (
                <div className="relative z-20 mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                  <span className="text-sm text-emerald-300 font-medium">
                    Nice warm-up! {wpm} Net WPM at {acc}% accuracy.
                  </span>
                  <Link href="/typing">
                    <Button size="sm">Full Test →</Button>
                  </Link>
                </div>
              )}
            </Card>
          </motion.div>
        </div>
      </section>

      {/* CORE PILLARS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: <Zap className="h-5 w-5 text-violet-400" />,
              title: 'Precision Typing Engine',
              desc: 'Verified Gross/Net WPM, CPM, accuracy, consistency variance, drift-free timers, and modifier filtering.',
            },
            {
              icon: <BarChart3 className="h-5 w-5 text-blue-400" />,
              title: 'Deep Analytics',
              desc: 'Per-second telemetry charts, historical progression, mode breakdowns, and weak-key diagnostics.',
            },
            {
              icon: <Swords className="h-5 w-5 text-purple-400" />,
              title: 'Live Multiplayer Races',
              desc: 'Create or join rooms with Supabase Realtime, countdown sync, live progress tracks, and podium finishes.',
            },
            {
              icon: <ShieldCheck className="h-5 w-5 text-emerald-400" />,
              title: 'Server-Verified Backend',
              desc: 'PostgreSQL + RLS policies, single-use session tokens, server-recalculated metrics, and anti-cheat checks.',
            },
          ].map((feat) => (
            <Card key={feat.title} hover className="p-5">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04] border border-violet-500/20">
                {feat.icon}
              </div>
              <h3 className="text-base font-semibold text-white">{feat.title}</h3>
              <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 7 GAME MODES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <Badge variant="blue" className="mb-2">7 Functional Modes</Badge>
            <h2 className="text-3xl font-bold text-white tracking-tight">Choose How You Train</h2>
            <p className="text-sm text-slate-400 mt-1">
              Every mode ships with custom rules, scoring formulas, analytics, and XP rewards.
            </p>
          </div>
          <Link href="/games">
            <Button variant="outline" size="sm">
              Explore All Modes <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {GAME_MODE_LIST.slice(0, 6).map((m) => (
            <Link key={m.id} href={m.id === 'custom' ? '/practice' : `/typing?mode=${m.id}`}>
              <Card hover className="h-full p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: `${m.accent}1f`,
                        borderColor: `${m.accent}45`,
                        color: m.accent,
                      }}
                    >
                      {MODE_ICONS[m.icon]}
                    </span>
                    <Badge variant={m.leaderboardEligible ? 'violet' : 'neutral'}>{m.badge}</Badge>
                  </div>
                  <h3 className="text-lg font-semibold text-white">{m.name}</h3>
                  <p className="text-xs text-violet-300/90 mt-0.5">{m.tagline}</p>
                  <p className="text-sm text-slate-400 mt-2 leading-relaxed">{m.description}</p>
                </div>
                <span className="text-xs font-medium text-violet-300 flex items-center gap-1">
                  Launch Mode <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* GAMIFICATION & CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 pb-16">
        <Card className="relative overflow-hidden border-violet-500/30 p-8 sm:p-12 text-center">
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-96 rounded-full bg-purple-600/20 blur-3xl" />
          <div className="relative z-10 max-w-2xl mx-auto">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Trophy className="h-6 w-6 text-amber-300" />
              <Award className="h-6 w-6 text-violet-300" />
              <Swords className="h-6 w-6 text-blue-400" />
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Built for Competitive Racers &amp; Daily Builders
            </h2>
            <p className="mt-3 text-slate-300 text-sm sm:text-base">
              Track your streaks, unlock 18 performance-based achievements, compare personal records, and climb global leaderboards.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/register">
                <Button size="lg">Create Free Account</Button>
              </Link>
              <Link href="/leaderboard">
                <Button size="lg" variant="secondary">View Leaderboards</Button>
              </Link>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
