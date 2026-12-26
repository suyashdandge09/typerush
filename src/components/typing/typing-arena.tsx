'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Flag,
  Heart,
  Keyboard as KeyboardIcon,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  DifficultyLevel,
  GameModeId,
  TypingMetrics,
  WpmSample,
} from '@/types';
import { GAME_MODES, calculateModeScore } from '@/lib/game-modes';
import { saveLocalTestResult } from '@/lib/local-store';
import { getPassageForMode } from '@/lib/passages';
import { playKeySound } from '@/lib/sound';
import {
  computeMetrics,
  diffTypedInput,
  evaluateTypedText,
  isPrintableTypingKey,
  round2,
} from '@/lib/typing-engine';
import { useApp } from '@/components/providers/app-provider';
import { VirtualKeyboard } from '@/components/keyboard/virtual-keyboard';
import { Badge, Button, Card, ProgressBar } from '@/components/ui/primitives';
import { ResultsDashboard } from './results-dashboard';
import { cn, formatDuration } from '@/lib/utils';

const DURATION_PRESETS: Array<15 | 30 | 60 | 120> = [15, 30, 60, 120];
const DIFFICULTIES: DifficultyLevel[] = ['easy', 'medium', 'hard', 'code'];

export interface TypingArenaProps {
  initialMode?: GameModeId;
  initialDuration?: number;
  initialDifficulty?: DifficultyLevel;
  customText?: string;
  customTitle?: string;
  compactModeSwitcher?: boolean;
}

export function TypingArena({
  initialMode = 'time-attack',
  initialDuration,
  initialDifficulty,
  customText,
  customTitle,
  compactModeSwitcher = false,
}: TypingArenaProps) {
  const {
    backendMode,
    isAuthenticated,
    preferences,
    updatePreferences,
    tests,
    refreshData,
    notify,
    notifyAchievements,
  } = useApp();

  const [mode, setMode] = useState<GameModeId>(initialMode);
  const modeDef = GAME_MODES[mode];

  const [durationSeconds, setDurationSeconds] = useState<number>(
    initialDuration ?? (modeDef.supportsDuration ? modeDef.defaultDuration || 60 : 0)
  );
  const [customDurationInput, setCustomDurationInput] = useState<string>('45');
  const [showCustomDuration, setShowCustomDuration] = useState(false);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    initialDifficulty ?? preferences.defaultDifficulty ?? 'medium'
  );
  const [includePunctuation, setIncludePunctuation] = useState<boolean>(
    preferences.includePunctuation
  );
  const [includeNumbers, setIncludeNumbers] = useState<boolean>(
    preferences.includeNumbers
  );

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [passageId, setPassageId] = useState<string>('init');
  const [passageTitle, setPassageTitle] = useState<string>(customTitle ?? 'Loading...');
  const [targetText, setTargetText] = useState<string>(customText ?? '');
  const [typedText, setTypedText] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'finished'>('idle');

  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [totalKeystrokes, setTotalKeystrokes] = useState<number>(0);
  const [correctKeystrokes, setCorrectKeystrokes] = useState<number>(0);
  const [incorrectKeystrokes, setIncorrectKeystrokes] = useState<number>(0);
  const [keyErrors, setKeyErrors] = useState<Record<string, number>>({});
  const [samples, setSamples] = useState<WpmSample[]>([]);
  const [livesLeft, setLivesLeft] = useState<number>(modeDef.mistakeLimit ?? 5);

  const [lastKey, setLastKey] = useState<{ key: string; code?: string; status: 'correct' | 'error' } | null>(null);
  const [pressedCodes, setPressedCodes] = useState<Set<string>>(new Set());
  const [activeModifiers, setActiveModifiers] = useState({ shift: false, ctrl: false, alt: false });
  const [isInputFocused, setIsInputFocused] = useState(false);

  const [finalResult, setFinalResult] = useState<{
    metrics: TypingMetrics;
    score: number;
    xpEarned: number;
    isPersonalBest: boolean;
    newlyUnlockedIds: string[];
    saveNotice: string | null;
  } | null>(null);

  const [isLoadingPassage, setIsLoadingPassage] = useState(false);

  // Refs for accurate drift-free timer (single timer instance guarantee)
  const containerRef = useRef<HTMLDivElement>(null);
  const hiddenInputRef = useRef<HTMLTextAreaElement>(null);
  const intervalRef = useRef<number | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const accumulatedMsRef = useRef<number>(0);
  const lastSampleSecondRef = useRef<number>(0);
  const finishedRef = useRef<boolean>(false);

  // Mirror mutable values in refs for timer tick & completion handler
  const stateRef = useRef({
    targetText,
    typedText,
    totalKeystrokes,
    correctKeystrokes,
    incorrectKeystrokes,
    keyErrors,
    samples,
    livesLeft,
    mode,
    difficulty,
    durationSeconds,
    passageId,
    sessionId,
  });

  useEffect(() => {
    stateRef.current = {
      targetText,
      typedText,
      totalKeystrokes,
      correctKeystrokes,
      incorrectKeystrokes,
      keyErrors,
      samples,
      livesLeft,
      mode,
      difficulty,
      durationSeconds,
      passageId,
      sessionId,
    };
  });

  const stopTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Load or generate passage (uses server session endpoint when Supabase auth is active)
  const initSession = useCallback(
    async (opts?: {
      nextMode?: GameModeId;
      nextDuration?: number;
      nextDifficulty?: DifficultyLevel;
      nextPunct?: boolean;
      nextNums?: boolean;
      overrideCustomText?: string;
    }) => {
      stopTimer();
      finishedRef.current = false;
      startedAtRef.current = null;
      accumulatedMsRef.current = 0;
      lastSampleSecondRef.current = 0;

      const m = opts?.nextMode ?? mode;
      const dur = opts?.nextDuration ?? durationSeconds;
      const diff = opts?.nextDifficulty ?? difficulty;
      const punct = opts?.nextPunct ?? includePunctuation;
      const nums = opts?.nextNums ?? includeNumbers;
      const custom = opts?.overrideCustomText ?? customText;

      setTypedText('');
      setStatus('idle');
      setElapsedMs(0);
      setTotalKeystrokes(0);
      setCorrectKeystrokes(0);
      setIncorrectKeystrokes(0);
      setKeyErrors({});
      setSamples([]);
      setFinalResult(null);
      setLivesLeft(GAME_MODES[m].mistakeLimit ?? 5);
      setLastKey(null);

      if (m === 'custom' && custom && custom.trim().length > 0) {
        setSessionId(null);
        setPassageId(`custom-${Date.now()}`);
        setPassageTitle(customTitle ?? 'Custom Practice Text');
        setTargetText(custom.trim().replace(/\r\n/g, '\n'));
        window.setTimeout(() => hiddenInputRef.current?.focus(), 40);
        return;
      }

      setIsLoadingPassage(true);
      try {
        if (backendMode === 'supabase' && isAuthenticated && m !== 'custom') {
          const res = await fetch('/api/sessions/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: m,
              durationSeconds: GAME_MODES[m].supportsDuration ? dur : 0,
              difficulty: diff,
              includePunctuation: punct,
              includeNumbers: nums,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            setSessionId(data.sessionId ?? null);
            setPassageId(data.passageId);
            setPassageTitle(data.passageTitle ?? GAME_MODES[m].name);
            setTargetText(data.passageText);
            return;
          }
        }
        const passage = getPassageForMode({
          mode: m,
          difficulty: diff,
          durationSeconds: dur || 60,
          includePunctuation: punct,
          includeNumbers: nums,
        });
        setSessionId(null);
        setPassageId(passage.id);
        setPassageTitle(passage.title);
        setTargetText(passage.text);
      } finally {
        setIsLoadingPassage(false);
        window.setTimeout(() => hiddenInputRef.current?.focus(), 40);
      }
    },
    [
      backendMode,
      customText,
      customTitle,
      difficulty,
      durationSeconds,
      includeNumbers,
      includePunctuation,
      isAuthenticated,
      mode,
      stopTimer,
    ]
  );

  // Sync external customText updates
  useEffect(() => {
    void initSession({
      nextMode: initialMode,
      nextDuration: initialDuration ?? (GAME_MODES[initialMode].supportsDuration ? GAME_MODES[initialMode].defaultDuration || 60 : 0),
      overrideCustomText: customText,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customText]);

  // Cleanup timer on unmount
  useEffect(() => stopTimer, [stopTimer]);

  const finishTest = useCallback(
    async (explicitElapsedMs?: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      stopTimer();

      const snap = stateRef.current;
      const finalElapsed =
        explicitElapsedMs ??
        accumulatedMsRef.current + (startedAtRef.current ? Date.now() - startedAtRef.current : 0);
      const safeElapsed = Math.max(1000, finalElapsed);

      setElapsedMs(safeElapsed);
      setStatus('finished');

      if (preferences.soundEnabled) {
        playKeySound('finish', preferences.soundVolume);
      }

      const metrics = computeMetrics({
        targetText: snap.targetText,
        typedText: snap.typedText,
        elapsedMs: safeElapsed,
        totalKeystrokes: snap.totalKeystrokes,
        correctKeystrokes: snap.correctKeystrokes,
        incorrectKeystrokes: snap.incorrectKeystrokes,
        samples: snap.samples,
      });

      const finalScore = calculateModeScore(snap.mode, {
        netWpm: metrics.netWpm,
        accuracy: metrics.accuracy,
        consistency: metrics.consistency,
        correctWords: metrics.correctWords,
        mistakes: metrics.incorrectChars,
        remainingLives: snap.livesLeft,
      });

      // Persist to Supabase backend when authenticated, otherwise local store
      if (backendMode === 'supabase' && isAuthenticated && snap.sessionId && snap.mode !== 'custom') {
        try {
          const res = await fetch('/api/tests/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sessionId: snap.sessionId,
              typedText: snap.typedText,
              elapsedMs: Math.round(safeElapsed),
              totalKeystrokes: Math.max(1, snap.totalKeystrokes),
              correctKeystrokes: snap.correctKeystrokes,
              incorrectKeystrokes: snap.incorrectKeystrokes,
              remainingLives: snap.livesLeft,
              keyErrors: snap.keyErrors,
              samples: snap.samples,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            setFinalResult({
              metrics: data.metrics ?? metrics,
              score: data.score ?? finalScore,
              xpEarned: data.xpEarned ?? 0,
              isPersonalBest: Boolean(data.test?.isPersonalBest),
              newlyUnlockedIds: data.newlyUnlockedIds ?? [],
              saveNotice: null,
            });
            if (data.newlyUnlockedIds?.length) {
              notifyAchievements(data.newlyUnlockedIds);
            }
            await refreshData();
            return;
          }
          const errData = await res.json().catch(() => ({}));
          setFinalResult({
            metrics,
            score: finalScore,
            xpEarned: 0,
            isPersonalBest: false,
            newlyUnlockedIds: [],
            saveNotice: `Not ranked on cloud: ${errData.error ?? 'validation failed'}.`,
          });
          return;
        } catch {
          // Fall through to local notice
        }
      }

      if (snap.typedText.length >= 3) {
        const saved = saveLocalTestResult({
          mode: snap.mode,
          difficulty: snap.difficulty,
          passageId: snap.passageId,
          durationSeconds: round2(safeElapsed / 1000),
          targetDurationSeconds: GAME_MODES[snap.mode].supportsDuration ? snap.durationSeconds : 0,
          grossWpm: metrics.grossWpm,
          netWpm: metrics.netWpm,
          cpm: metrics.cpm,
          accuracy: metrics.accuracy,
          consistency: metrics.consistency,
          correctChars: metrics.correctChars,
          incorrectChars: metrics.incorrectChars,
          totalChars: metrics.totalCharsTyped,
          totalWords: metrics.totalWords,
          correctWords: metrics.correctWords,
          errorRate: metrics.errorRate,
          remainingLives: snap.livesLeft,
          keyErrors: snap.keyErrors,
          wpmTimeline: snap.samples,
        });

        setFinalResult({
          metrics,
          score: finalScore,
          xpEarned: saved.xpEarned,
          isPersonalBest: saved.record.isPersonalBest,
          newlyUnlockedIds: saved.newlyUnlockedIds,
          saveNotice:
            backendMode === 'local'
              ? 'Saved in local browser mode. Configure Supabase to sync globally and join official rankings.'
              : 'Saved locally (sign in to submit verified global leaderboard scores).',
        });

        if (saved.newlyUnlockedIds.length > 0) {
          notifyAchievements(saved.newlyUnlockedIds);
        } else if (saved.record.isPersonalBest) {
          notify({
            variant: 'success',
            title: 'New Personal Best!',
            description: `${metrics.netWpm} Net WPM in ${GAME_MODES[snap.mode].name}`,
          });
        }
        await refreshData();
      } else {
        setFinalResult({
          metrics,
          score: finalScore,
          xpEarned: 0,
          isPersonalBest: false,
          newlyUnlockedIds: [],
          saveNotice: 'Type at least a few characters to record stats.',
        });
      }
    },
    [
      backendMode,
      isAuthenticated,
      notify,
      notifyAchievements,
      preferences.soundEnabled,
      preferences.soundVolume,
      refreshData,
      stopTimer,
    ]
  );

  // Single guaranteed interval timer
  const startTimerLoop = useCallback(() => {
    stopTimer();
    startedAtRef.current = Date.now();
    intervalRef.current = window.setInterval(() => {
      if (startedAtRef.current === null || finishedRef.current) return;
      const nowElapsed = accumulatedMsRef.current + (Date.now() - startedAtRef.current);
      setElapsedMs(nowElapsed);

      const snap = stateRef.current;
      const currentSec = Math.floor(nowElapsed / 1000);
      if (currentSec > lastSampleSecondRef.current && currentSec >= 1) {
        lastSampleSecondRef.current = currentSec;
        const m = computeMetrics({
          targetText: snap.targetText,
          typedText: snap.typedText,
          elapsedMs: nowElapsed,
          totalKeystrokes: snap.totalKeystrokes,
          correctKeystrokes: snap.correctKeystrokes,
          incorrectKeystrokes: snap.incorrectKeystrokes,
          samples: snap.samples,
        });
        setSamples((prev) => [
          ...prev,
          {
            second: currentSec,
            grossWpm: m.grossWpm,
            netWpm: m.netWpm,
            errors: m.incorrectChars,
            accuracy: m.accuracy,
          },
        ]);
      }

      if (
        GAME_MODES[snap.mode].supportsDuration &&
        snap.durationSeconds > 0 &&
        nowElapsed >= snap.durationSeconds * 1000
      ) {
        void finishTest(snap.durationSeconds * 1000);
      }
    }, 100);
  }, [finishTest, stopTimer]);

  const handlePauseToggle = () => {
    if (status === 'running') {
      if (startedAtRef.current !== null) {
        accumulatedMsRef.current += Date.now() - startedAtRef.current;
        startedAtRef.current = null;
      }
      stopTimer();
      setStatus('paused');
    } else if (status === 'paused') {
      setStatus('running');
      startTimerLoop();
      hiddenInputRef.current?.focus();
    }
  };

  const handleRestartSamePassage = () => {
    stopTimer();
    finishedRef.current = false;
    startedAtRef.current = null;
    accumulatedMsRef.current = 0;
    lastSampleSecondRef.current = 0;
    setTypedText('');
    setStatus('idle');
    setElapsedMs(0);
    setTotalKeystrokes(0);
    setCorrectKeystrokes(0);
    setIncorrectKeystrokes(0);
    setKeyErrors({});
    setSamples([]);
    setFinalResult(null);
    setLivesLeft(modeDef.mistakeLimit ?? 5);
    setLastKey(null);
    hiddenInputRef.current?.focus();
  };

  // Unified character insertion handler (shared by physical keyboards, mobile soft keyboards & virtual keys)
  const applyInsertedChars = (rawChars: string, keyCode?: string) => {
    if (!rawChars || status === 'finished' || status === 'paused' || isLoadingPassage || !targetText) {
      return;
    }

    let nextTyped = typedText;
    let nextTotal = totalKeystrokes;
    let nextCorrect = correctKeystrokes;
    let nextIncorrect = incorrectKeystrokes;
    let nextLives = livesLeft;
    let nextErrors: Record<string, number> | null = null;
    let lastFeedback: { key: string; code?: string; status: 'correct' | 'error' } | null = null;
    let lastSound: 'correct' | 'space' | 'error' | null = null;
    let hitSurvivalLimit = false;

    for (const inputChar of rawChars) {
      const idx = nextTyped.length;
      if (idx >= targetText.length) break;

      const expectedChar = targetText[idx];
      const isCorrect = inputChar === expectedChar;
      nextTyped += inputChar;
      nextTotal += 1;

      if (isCorrect) {
        nextCorrect += 1;
        lastFeedback = { key: inputChar, code: keyCode, status: 'correct' };
        lastSound = inputChar === ' ' ? 'space' : 'correct';
      } else {
        nextIncorrect += 1;
        lastFeedback = { key: inputChar, code: keyCode, status: 'error' };
        lastSound = 'error';
        if (!nextErrors) nextErrors = { ...keyErrors };
        const errKey = expectedChar.toLowerCase();
        nextErrors[errKey] = (nextErrors[errKey] ?? 0) + 1;

        if (mode === 'survival') {
          nextLives = Math.max(0, nextLives - 1);
          if (nextLives === 0) {
            hitSurvivalLimit = true;
            break;
          }
        }
      }
    }

    if (nextTyped.length === typedText.length) return;

    // Start countdown strictly on the first valid typed character
    if (status === 'idle') {
      setStatus('running');
      startTimerLoop();
    }

    setTypedText(nextTyped);
    setTotalKeystrokes(nextTotal);
    setCorrectKeystrokes(nextCorrect);
    setIncorrectKeystrokes(nextIncorrect);
    if (nextErrors) setKeyErrors(nextErrors);
    if (lastFeedback) setLastKey(lastFeedback);
    if (mode === 'survival') setLivesLeft(nextLives);

    if (preferences.soundEnabled && lastSound) {
      playKeySound(lastSound, preferences.soundVolume);
    }

    if (hitSurvivalLimit || nextTyped.length >= targetText.length) {
      window.setTimeout(() => void finishTest(), 20);
    }
  };

  const applyBackspace = (deleteWord = false) => {
    if (typedText.length === 0) return;
    if (deleteWord) {
      const trimmed = typedText.trimEnd();
      const lastSpace = trimmed.lastIndexOf(' ');
      setTypedText(lastSpace >= 0 ? trimmed.slice(0, lastSpace + 1) : '');
    } else {
      setTypedText((prev) => prev.slice(0, -1));
    }
    setLastKey({ key: 'Backspace', code: 'Backspace', status: 'correct' });
  };

  // Process physical keyboard events (desktop) — ignores IME / Unidentified so onChange handles mobile cleanly
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    setActiveModifiers({ shift: e.shiftKey, ctrl: e.ctrlKey, alt: e.altKey });
    if (e.code) {
      setPressedCodes((prev) => {
        const next = new Set(prev);
        next.add(e.code);
        return next;
      });
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      handleRestartSamePassage();
      return;
    }

    if (e.key === 'Escape' && status === 'running') {
      e.preventDefault();
      handlePauseToggle();
      return;
    }

    if (status === 'finished' || status === 'paused' || isLoadingPassage || !targetText) return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      applyBackspace(e.ctrlKey || e.metaKey);
      return;
    }

    if (
      !isPrintableTypingKey({
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        isComposing: e.nativeEvent.isComposing,
      })
    ) {
      return;
    }

    e.preventDefault();
    const inputChar = e.key === 'Enter' ? '\n' : e.key;
    applyInsertedChars(inputChar, e.code);
  };

  // Handles Android (Gboard, Samsung Keyboard) & iOS (Safari/WebKit) soft keyboard input
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (status === 'finished' || status === 'paused' || isLoadingPassage || !targetText) return;
    const diff = diffTypedInput(typedText, e.target.value, targetText.length);
    if (diff.kind === 'noop') return;

    if (diff.kind === 'delete') {
      setTypedText(diff.nextValue);
      setLastKey({ key: 'Backspace', code: 'Backspace', status: 'correct' });
      return;
    }

    if (diff.kind === 'insert') {
      applyInsertedChars(diff.inserted);
      return;
    }

    // Autocorrect / mid-buffer replacement
    if (status === 'idle') {
      setStatus('running');
      startTimerLoop();
    }
    const nextErrors = { ...keyErrors };
    let addedCorrect = 0;
    let addedIncorrect = 0;
    for (let i = 0; i < diff.inserted.length; i++) {
      const expectedChar = targetText[diff.startIndex + i];
      if (diff.inserted[i] === expectedChar) {
        addedCorrect++;
      } else {
        addedIncorrect++;
        if (expectedChar) {
          const errKey = expectedChar.toLowerCase();
          nextErrors[errKey] = (nextErrors[errKey] ?? 0) + 1;
        }
      }
    }
    setTypedText(diff.nextValue);
    setTotalKeystrokes((prev) => prev + diff.inserted.length);
    if (addedCorrect > 0) setCorrectKeystrokes((prev) => prev + addedCorrect);
    if (addedIncorrect > 0) {
      setIncorrectKeystrokes((prev) => prev + addedIncorrect);
      setKeyErrors(nextErrors);
    }
    const lastCh = diff.inserted[diff.inserted.length - 1];
    if (lastCh) {
      setLastKey({
        key: lastCh,
        status: lastCh === targetText[diff.nextValue.length - 1] ? 'correct' : 'error',
      });
    }
    if (diff.nextValue.length >= targetText.length) {
      window.setTimeout(() => void finishTest(), 20);
    }
  };

  // Handles direct taps on the on-screen virtual keyboard (works on touch screens too)
  const handleVirtualKeyPress = (key: string, code: string) => {
    if (status === 'finished' || status === 'paused' || isLoadingPassage || !targetText) return;
    if (key === 'Backspace') {
      applyBackspace(false);
    } else {
      applyInsertedChars(key, code);
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    setActiveModifiers({ shift: e.shiftKey, ctrl: e.ctrlKey, alt: e.altKey });
    setPressedCodes((prev) => {
      const next = new Set(prev);
      next.delete(e.code);
      return next;
    });
  };

  const handleModeChange = (nextMode: GameModeId) => {
    setMode(nextMode);
    const nextDur = GAME_MODES[nextMode].supportsDuration
      ? GAME_MODES[nextMode].defaultDuration || 60
      : 0;
    setDurationSeconds(nextDur);
    void initSession({ nextMode, nextDuration: nextDur });
  };

  const handleDurationChange = (nextDur: number) => {
    setDurationSeconds(nextDur);
    setShowCustomDuration(false);
    void initSession({ nextDuration: nextDur });
  };

  const handleApplyCustomDuration = () => {
    const val = Math.max(5, Math.min(600, Math.floor(Number(customDurationInput) || 45)));
    setDurationSeconds(val);
    setShowCustomDuration(false);
    void initSession({ nextDuration: val });
  };

  const evaluated = useMemo(() => evaluateTypedText(targetText, typedText), [targetText, typedText]);
  const liveMetrics = useMemo(
    () =>
      computeMetrics({
        targetText,
        typedText,
        elapsedMs,
        totalKeystrokes,
        correctKeystrokes,
        incorrectKeystrokes,
        samples,
      }),
    [correctKeystrokes, elapsedMs, incorrectKeystrokes, samples, targetText, totalKeystrokes, typedText]
  );

  const remainingSeconds =
    modeDef.supportsDuration && durationSeconds > 0
      ? Math.max(0, durationSeconds - elapsedMs / 1000)
      : elapsedMs / 1000;

  const progressPct =
    modeDef.supportsDuration && durationSeconds > 0
      ? Math.min(100, (elapsedMs / (durationSeconds * 1000)) * 100)
      : targetText.length > 0
      ? Math.min(100, (typedText.length / targetText.length) * 100)
      : 0;

  const previousTest = useMemo(() => tests.find((t) => t.mode === mode) ?? null, [tests, mode]);

  const fontSizeClass =
    preferences.fontSize === 'sm'
      ? 'text-lg leading-relaxed'
      : preferences.fontSize === 'md'
      ? 'text-xl leading-relaxed'
      : preferences.fontSize === 'xl'
      ? 'text-3xl leading-[1.75]'
      : 'text-2xl leading-[1.7]';

  const targetChar = typedText.length < targetText.length ? targetText[typedText.length] : null;

  if (status === 'finished' && finalResult) {
    return (
      <ResultsDashboard
        mode={mode}
        metrics={finalResult.metrics}
        score={finalResult.score}
        xpEarned={finalResult.xpEarned}
        isPersonalBest={finalResult.isPersonalBest}
        samples={samples}
        keyErrors={keyErrors}
        previousTest={previousTest}
        newlyUnlockedIds={finalResult.newlyUnlockedIds}
        saveNotice={finalResult.saveNotice}
        onRestart={handleRestartSamePassage}
        onNewPassage={() => void initSession()}
      />
    );
  }

  return (
    <div ref={containerRef} className="space-y-5">
      {/* Control Toolbar */}
      <Card className="p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {!compactModeSwitcher &&
            (['time-attack', 'word-rush', 'accuracy', 'paragraph', 'zen', 'survival'] as GameModeId[]).map(
              (mId) => (
                <button
                  key={mId}
                  type="button"
                  onClick={() => handleModeChange(mId)}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer',
                    mode === mId
                      ? 'bg-violet-500/25 text-white border border-violet-400/50'
                      : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                  )}
                >
                  {GAME_MODES[mId].shortName}
                </button>
              )
            )}
          {compactModeSwitcher && (
            <Badge variant="violet">{modeDef.name}</Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Duration presets */}
          {modeDef.supportsDuration && (
            <div className="flex items-center gap-1 rounded-lg bg-[#0b0b14] p-1 border border-white/5">
              {DURATION_PRESETS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDurationChange(d)}
                  className={cn(
                    'rounded-md px-2 py-1 text-xs font-mono transition cursor-pointer',
                    durationSeconds === d && !showCustomDuration
                      ? 'bg-violet-500 text-white font-semibold'
                      : 'text-slate-400 hover:text-white'
                  )}
                >
                  {d}s
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowCustomDuration((s) => !s)}
                className={cn(
                  'rounded-md px-2 py-1 text-xs transition cursor-pointer',
                  showCustomDuration || !DURATION_PRESETS.includes(durationSeconds as 15 | 30 | 60 | 120)
                    ? 'bg-violet-500/30 text-violet-200'
                    : 'text-slate-400 hover:text-white'
                )}
              >
                Custom
              </button>
            </div>
          )}

          {showCustomDuration && (
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={5}
                max={600}
                value={customDurationInput}
                onChange={(e) => setCustomDurationInput(e.target.value)}
                className="w-16 rounded-lg border border-violet-500/30 bg-[#0b0b14] px-2 py-1 text-xs font-mono text-white"
              />
              <Button size="sm" onClick={handleApplyCustomDuration}>
                Set
              </Button>
            </div>
          )}

          {/* Difficulty */}
          {mode !== 'custom' && (
            <div className="flex items-center gap-1 rounded-lg bg-[#0b0b14] p-1 border border-white/5">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDifficulty(d);
                    void initSession({ nextDifficulty: d });
                  }}
                  className={cn(
                    'rounded-md px-2 py-1 text-[11px] capitalize transition cursor-pointer',
                    difficulty === d
                      ? 'bg-blue-500/25 text-blue-200 font-medium'
                      : 'text-slate-400 hover:text-white'
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
          )}

          {/* Punctuation / Numbers */}
          {(mode === 'time-attack' || mode === 'word-rush' || mode === 'zen') && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const next = !includePunctuation;
                  setIncludePunctuation(next);
                  void initSession({ nextPunct: next });
                }}
                className={cn(
                  'rounded-lg px-2 py-1 text-[11px] border transition cursor-pointer',
                  includePunctuation
                    ? 'border-violet-400/50 bg-violet-500/15 text-violet-200'
                    : 'border-white/10 text-slate-400 hover:text-white'
                )}
              >
                @ Punct
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !includeNumbers;
                  setIncludeNumbers(next);
                  void initSession({ nextNums: next });
                }}
                className={cn(
                  'rounded-lg px-2 py-1 text-[11px] border transition cursor-pointer',
                  includeNumbers
                    ? 'border-violet-400/50 bg-violet-500/15 text-violet-200'
                    : 'border-white/10 text-slate-400 hover:text-white'
                )}
              >
                # Nums
              </button>
            </div>
          )}

          {/* Quick toggles */}
          <button
            type="button"
            onClick={() => void updatePreferences({ soundEnabled: !preferences.soundEnabled })}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:text-white hover:border-violet-400/40 cursor-pointer"
            title={preferences.soundEnabled ? 'Mute key sounds' : 'Enable key sounds'}
          >
            {preferences.soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => void updatePreferences({ showVirtualKeyboard: !preferences.showVirtualKeyboard })}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer',
              preferences.showVirtualKeyboard
                ? 'border-violet-400/40 text-violet-300 bg-violet-500/10'
                : 'border-white/10 text-slate-400 hover:text-white'
            )}
            title="Toggle virtual keyboard"
          >
            <KeyboardIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </Card>

      {/* Live HUD */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="px-4 py-3 flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-violet-400" />
            {modeDef.supportsDuration ? 'Remaining' : 'Elapsed'}
          </span>
          <span className={cn('text-2xl font-mono font-bold', modeDef.supportsDuration && remainingSeconds <= 5 && status === 'running' ? 'text-rose-400' : 'text-white')}>
            {preferences.showLiveTimer ? formatDuration(Math.ceil(remainingSeconds)) : '—'}
          </span>
        </Card>

        <Card className="px-4 py-3 flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wider text-slate-400">Net WPM</span>
          <span className="text-2xl font-mono font-bold text-violet-300">
            {preferences.showLiveWpm ? liveMetrics.netWpm : '—'}
          </span>
        </Card>

        <Card className="px-4 py-3 flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wider text-slate-400">Accuracy</span>
          <span className={cn('text-2xl font-mono font-bold', liveMetrics.accuracy >= 96 ? 'text-emerald-400' : liveMetrics.accuracy >= 90 ? 'text-amber-300' : 'text-rose-400')}>
            {liveMetrics.accuracy}%
          </span>
        </Card>

        <Card className="px-4 py-3 flex items-center justify-between">
          {mode === 'survival' ? (
            <>
              <span className="text-[11px] uppercase tracking-wider text-slate-400">Lives</span>
              <div className="flex items-center gap-1">
                {Array.from({ length: modeDef.mistakeLimit ?? 5 }).map((_, idx) => (
                  <Heart
                    key={idx}
                    className={cn(
                      'h-4 w-4 transition',
                      idx < livesLeft ? 'text-rose-500 fill-rose-500' : 'text-slate-700'
                    )}
                  />
                ))}
              </div>
            </>
          ) : (
            <>
              <span className="text-[11px] uppercase tracking-wider text-slate-400">Words</span>
              <span className="text-2xl font-mono font-bold text-blue-300">
                {evaluated.correctWords}
                <span className="text-xs font-normal text-slate-500 ml-1">ok</span>
              </span>
            </>
          )}
        </Card>
      </div>

      {/* Typing Canvas */}
      <Card
        className={cn(
          'relative p-5 sm:p-8 transition-all cursor-text border-violet-500/20',
          status === 'running' && 'border-violet-400/45 shadow-[0_0_40px_-18px_rgba(139,92,246,0.55)]'
        )}
        onClick={() => hiddenInputRef.current?.focus()}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="font-medium text-slate-200">{passageTitle}</span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:inline">
              {status === 'idle'
                ? 'Start typing to begin the timer'
                : status === 'paused'
                ? 'Paused — click Resume or press Pause'
                : 'Tab to restart • Esc to pause'}
            </span>
            {!isInputFocused && status === 'idle' && (
              <span className="sm:hidden text-violet-300 font-medium">• Tap text to type</span>
            )}
          </div>
          {backendMode === 'supabase' && isAuthenticated && mode !== 'custom' && (
            <Badge variant="green">
              <Sparkles className="h-3 w-3" />
              Verified
            </Badge>
          )}
        </div>

        <ProgressBar value={progressPct} max={100} className="mb-5" />

        {/* Hidden input capturing physical keyboards AND Android/iOS soft keyboards */}
        <textarea
          ref={hiddenInputRef}
          aria-label="Typing input field"
          value={typedText}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onFocus={() => setIsInputFocused(true)}
          onBlur={() => {
            setIsInputFocused(false);
            setPressedCodes(new Set());
            setActiveModifiers({ shift: false, ctrl: false, alt: false });
          }}
          inputMode="text"
          enterKeyHint="done"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          data-gramm="false"
          disabled={status === 'paused' || status === 'finished'}
          className={cn(
            'absolute inset-0 z-[5] h-full w-full opacity-0 text-[16px] cursor-text resize-none',
            (status === 'paused' || status === 'finished') && 'pointer-events-none'
          )}
        />

        {/* Character Display */}
        <div
          className={cn(
            'relative z-10 pointer-events-none font-mono tracking-[0.015em] max-h-[260px] overflow-y-auto pr-2 whitespace-pre-wrap break-words select-none',
            fontSizeClass,
            status === 'paused' && 'blur-sm opacity-45'
          )}
        >
          {isLoadingPassage ? (
            <div className="py-12 text-center text-sm text-slate-400">Preparing verified passage...</div>
          ) : (
            targetText.split('').map((char, idx) => {
              const charState = evaluated.statuses[idx] ?? 'untyped';
              const displayChar = char === '\n' ? '↵\n' : char;

              if (charState === 'correct') {
                return (
                  <span key={idx} className="text-slate-100">
                    {displayChar}
                  </span>
                );
              }
              if (charState === 'incorrect') {
                return (
                  <span
                    key={idx}
                    className="rounded-[3px] bg-rose-500/25 text-rose-300 underline decoration-rose-500/80 underline-offset-4"
                  >
                    {char === ' ' ? '·' : displayChar}
                  </span>
                );
              }
              if (charState === 'current') {
                return (
                  <span
                    key={idx}
                    className={cn(
                      'relative text-violet-200',
                      preferences.caretStyle === 'block' && 'bg-violet-500/45 text-white rounded-[3px]',
                      preferences.caretStyle === 'underline' && 'border-b-2 border-violet-400'
                    )}
                  >
                    {preferences.caretStyle === 'line' && (
                      <span className="caret-blink absolute -left-[1px] top-[12%] h-[76%] w-[2.5px] rounded-full bg-violet-400 shadow-[0_0_8px_#a855f7]" />
                    )}
                    {displayChar}
                  </span>
                );
              }
              return (
                <span key={idx} className="text-slate-500/85">
                  {displayChar}
                </span>
              );
            })
          )}
        </div>

        {/* Pause overlay */}
        {status === 'paused' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#06060b]/55 rounded-2xl">
            <p className="text-lg font-bold text-white mb-3">Session Paused</p>
            <Button onClick={handlePauseToggle}>
              <Play className="h-4 w-4" />
              Resume
            </Button>
          </div>
        )}

        {/* Action Footer */}
        <div className="relative z-20 mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={handleRestartSamePassage}>
              <RotateCcw className="h-3.5 w-3.5" />
              Restart
            </Button>
            <Button size="sm" variant="outline" onClick={() => void initSession()}>
              New Text
            </Button>
            {(status === 'running' || status === 'paused') && (
              <Button size="sm" variant="ghost" onClick={handlePauseToggle}>
                {status === 'paused' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {status === 'paused' ? 'Resume' : 'Pause'}
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {(mode === 'zen' || mode === 'custom' || status === 'running' || status === 'paused') && (
              <Button
                size="sm"
                variant="outline"
                disabled={typedText.length === 0}
                onClick={() => void finishTest()}
              >
                <Flag className="h-3.5 w-3.5 text-emerald-400" />
                Finish &amp; View Results
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Interactive Virtual Keyboard (highlights physical keys & accepts taps on mobile) */}
      {preferences.showVirtualKeyboard && (
        <VirtualKeyboard
          targetChar={targetChar}
          lastKey={lastKey}
          pressedCodes={pressedCodes}
          activeModifiers={activeModifiers}
          onKeyPress={handleVirtualKeyPress}
        />
      )}
    </div>
  );
}
