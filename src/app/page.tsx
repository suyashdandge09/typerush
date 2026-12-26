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
    <div className="bg-grid-pattern overflow-hidden">
      {/* HERO */}
      <section className="relative pt-16 pb-16 sm:pt-24 sm:pb-24">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[440px] w-[820px] rounded-full bg-violet-600/18 blur-[130px]" />

        <div className="mx-auto max-w-6xl px-4 sm:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="text-center max-w-3xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-3.5 py-1 text-xs font-medium text-zinc-300 mb-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-400 shadow-[0_0_8px_#a78bfa]" />
              Competitive Typing Platform • Desktop, Android &amp; iOS
            </div>
            <h1 className="text-4xl sm:text-6xl lg:text-[68px] font-bold tracking-[-0.035em] leading-[1.04] text-white">
              Master Your Speed.
              <br />
              <span className="text-gradient-purple">Own Every Keystroke.</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-zinc-400 max-w-xl mx-auto leading-relaxed">
              A precision typing engine with 7 competitive modes, server-verified leaderboards, deep telemetry, and real-time multiplayer races.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link href="/typing">
                <Button size="lg" className="glow-violet h-12 px-7 rounded-full">
                  Start Typing Test
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/multiplayer">
                <Button size="lg" variant="secondary" className="h-12 px-7 rounded-full">
                  <Swords className="h-4 w-4 text-violet-300" />
                  Multiplayer Arena
                </Button>
              </Link>
            </div>

            {/* Subtle Trust Spec Strip */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] text-zinc-500">
              <span className="flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-zinc-600" />7 Game Modes</span>
              <span className="flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-zinc-600" />SHA-256 Anti-Cheat</span>
              <span className="flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-zinc-600" />Realtime Races</span>
              <span className="flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-zinc-600" />18 Achievements</span>
            </div>
          </motion.div>

          {/* Interactive Live Preview Console */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.52, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="mt-14 max-w-4xl mx-auto"
          >
            <div className="rounded-2xl p-[1px] bg-gradient-to-b from-violet-400/35 via-white/10 to-white/[0.03] shadow-[0_30px_90px_-28px_rgba(124,58,237,0.35)]">
              <div
                className="relative rounded-[15px] bg-[#0a0a11] p-5 sm:p-8 cursor-text overflow-hidden"
                onClick={() => inputRef.current?.focus()}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-white/[0.07]">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                      <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                      <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    </div>
                    <span className="h-3 w-[1px] bg-white/10" />
                    <span className="flex items-center gap-2 text-xs text-zinc-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Interactive preview — tap or type anywhere
                    </span>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                    <span className="text-violet-300 font-semibold">{wpm} WPM</span>
                    <span className="text-emerald-400 font-semibold">{acc}% ACC</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        resetDemo();
                      }}
                      className="relative z-20 rounded-md border border-white/10 px-2 py-0.5 text-zinc-400 hover:text-white hover:border-white/25 transition cursor-pointer"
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

                <p className="font-mono text-lg sm:text-[23px] leading-[1.7] tracking-[0.01em] select-none pointer-events-none">
                  {DEMO_TEXT.split('').map((char, idx) => {
                    const st = evaluated.statuses[idx];
                    return (
                      <span
                        key={idx}
                        className={cn(
                          st === 'correct' && 'text-zinc-100',
                          st === 'incorrect' && 'bg-rose-500/20 text-rose-300 underline decoration-rose-500/80 underline-offset-4 rounded-[2px]',
                          st === 'current' && 'relative text-violet-200',
                          st === 'untyped' && 'text-zinc-600'
                        )}
                      >
                        {st === 'current' && (
                          <span className="caret-blink absolute -left-[1px] top-[12%] h-[76%] w-[2px] rounded-full bg-violet-400 shadow-[0_0_8px_#a855f7]" />
                        )}
                        {char}
                      </span>
                    );
                  })}
                </p>

                {finishedAt && (
                  <div className="relative z-20 mt-6 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm text-emerald-300 font-medium">
                      Warm-up complete — <span className="font-mono font-bold text-white">{wpm} Net WPM</span> at {acc}% accuracy.
                    </span>
                    <Link href="/typing">
                      <Button size="sm" className="rounded-full">Launch Full Test →</Button>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* BENTO CAPABILITIES */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="max-w-xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-400 mb-2">
            Engineered for Performance
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-white">
            Built like a developer tool. Played like a game.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <Card hover className="md:col-span-3 p-7 flex flex-col justify-between gap-6">
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/12 border border-violet-400/25">
                <Zap className="h-5 w-5 text-violet-300" />
              </div>
              <h3 className="text-xl font-semibold tracking-[-0.015em] text-white">Precision Typing Engine</h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed max-w-md">
                Real-time Gross &amp; Net WPM, CPM, accuracy, and consistency variance with drift-free timers, modifier filtering, and full Android/iOS soft keyboard support.
              </p>
            </div>
            <div className="flex items-center gap-4 pt-4 border-t border-white/[0.06] font-mono text-xs text-zinc-400 tabular-nums">
              <span><strong className="text-white">0ms</strong> key latency</span>
              <span><strong className="text-white">1Hz</strong> telemetry</span>
              <span><strong className="text-white">14</strong> unit tests</span>
            </div>
          </Card>

          <Card hover className="md:col-span-3 p-7 flex flex-col justify-between gap-6">
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/12 border border-blue-400/25">
                <ShieldCheck className="h-5 w-5 text-blue-300" />
              </div>
              <h3 className="text-xl font-semibold tracking-[-0.015em] text-white">Server-Verified Integrity</h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed max-w-md">
                Every ranked test receives a single-use SHA-256 session token. PostgreSQL + RLS locks XP and scores so client tampering is blocked at the database layer.
              </p>
            </div>
            <div className="flex items-center gap-4 pt-4 border-t border-white/[0.06] font-mono text-xs text-zinc-400">
              <span><strong className="text-white">RLS</strong> enforced</span>
              <span><strong className="text-white">SHA-256</strong> passages</span>
              <span><strong className="text-white">Zod</strong> validated</span>
            </div>
          </Card>

          <Card hover className="md:col-span-2 p-6">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.05] border border-white/10">
              <BarChart3 className="h-4 w-4 text-violet-300" />
            </div>
            <h3 className="text-base font-semibold text-white">Deep Analytics</h3>
            <p className="mt-1.5 text-sm text-zinc-400 leading-relaxed">
              Interactive speed curves, mode comparisons, and per-key error heatmaps pinpoint weak fingers.
            </p>
          </Card>

          <Card hover className="md:col-span-2 p-6">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.05] border border-white/10">
              <Swords className="h-4 w-4 text-blue-300" />
            </div>
            <h3 className="text-base font-semibold text-white">Live Multiplayer Races</h3>
            <p className="mt-1.5 text-sm text-zinc-400 leading-relaxed">
              Create private or public rooms synced over Supabase Realtime with countdowns and live standings.
            </p>
          </Card>

          <Card hover className="md:col-span-2 p-6">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.05] border border-white/10">
              <Keyboard className="h-4 w-4 text-emerald-300" />
            </div>
            <h3 className="text-base font-semibold text-white">Interactive QWERTY Deck</h3>
            <p className="mt-1.5 text-sm text-zinc-400 leading-relaxed">
              Live target key glow, modifier visualization, error flashes, and touch-tappable mobile keys.
            </p>
          </Card>
        </div>
      </section>

      {/* GAME MODES */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-400 mb-2">
              7 Functional Modes
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-white">
              Choose How You Train
            </h2>
          </div>
          <Link href="/games">
            <Button variant="outline" size="sm" className="rounded-full px-4">
              Explore All Modes <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {GAME_MODE_LIST.slice(0, 6).map((m) => (
            <Link key={m.id} href={m.id === 'custom' ? '/practice' : `/typing?mode=${m.id}`} className="group">
              <Card hover className="h-full p-6 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: `${m.accent}18`,
                        borderColor: `${m.accent}35`,
                        color: m.accent,
                      }}
                    >
                      {MODE_ICONS[m.icon]}
                    </span>
                    <Badge variant={m.leaderboardEligible ? 'violet' : 'neutral'}>{m.badge}</Badge>
                  </div>
                  <h3 className="text-lg font-semibold tracking-[-0.01em] text-white">{m.name}</h3>
                  <p className="text-xs text-zinc-400 mt-1">{m.tagline}</p>
                  <p className="text-sm text-zinc-500 mt-2.5 leading-relaxed">{m.description}</p>
                </div>
                <span className="text-xs font-medium text-zinc-300 group-hover:text-violet-300 flex items-center gap-1 transition">
                  Launch Mode
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 pt-8 pb-6">
        <div className="rounded-3xl p-[1px] bg-gradient-to-b from-violet-500/35 via-white/10 to-white/[0.02]">
          <div className="relative overflow-hidden rounded-[23px] bg-[#0a0a12] px-6 py-14 sm:px-14 sm:py-20 text-center">
            <div className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-72 w-[520px] rounded-full bg-violet-600/20 blur-[110px]" />
            <div className="relative z-10 max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-3 mb-5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5">
                <Trophy className="h-4 w-4 text-amber-300" />
                <Award className="h-4 w-4 text-violet-300" />
                <Swords className="h-4 w-4 text-blue-300" />
                <span className="text-xs text-zinc-300 font-medium">Free Forever • Cloud Synced</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-white leading-[1.08]">
                Ready to break your
                <br />
                personal record?
              </h2>
              <p className="mt-4 text-zinc-400 text-sm sm:text-base max-w-lg mx-auto">
                Build your daily streak, unlock 18 performance-verified badges, and compete on global leaderboards.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/register">
                  <Button size="lg" className="rounded-full px-7 glow-violet">
                    Create Free Account
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/leaderboard">
                  <Button size="lg" variant="secondary" className="rounded-full px-7">
                    View Leaderboards
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
