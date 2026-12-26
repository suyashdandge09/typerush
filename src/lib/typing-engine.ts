import type { CharStatus, TypingMetrics, WpmSample } from '@/types';

/**
 * TypeRush Core Typing Engine
 *
 * Formulas:
 * - Gross WPM = (Total characters typed / 5) / elapsed minutes
 * - Net WPM   = max(0, Gross WPM - (Uncorrected errors / elapsed minutes))
 *   where uncorrected errors = characters in the current typed buffer that do not match the target.
 * - CPM       = Correct characters / elapsed minutes
 * - Accuracy  = (Correct keystrokes / Total keystrokes) * 100  (100% if 0 keystrokes)
 * - ErrorRate = (Incorrect keystrokes / Total keystrokes) * 100 (0% if 0 keystrokes)
 * - Consistency = clamp(0, 100, 100 - (stdDev(sampleWpm) / mean(sampleWpm)) * 100)
 */

export function calculateGrossWpm(totalCharsTyped: number, elapsedMs: number): number {
  if (elapsedMs <= 0 || totalCharsTyped <= 0) return 0;
  const elapsedMinutes = elapsedMs / 60000;
  return round2((totalCharsTyped / 5) / elapsedMinutes);
}

export function calculateNetWpm(
  totalCharsTyped: number,
  uncorrectedErrors: number,
  elapsedMs: number
): number {
  if (elapsedMs <= 0 || totalCharsTyped <= 0) return 0;
  const elapsedMinutes = elapsedMs / 60000;
  const gross = (totalCharsTyped / 5) / elapsedMinutes;
  const errorPenalty = Math.max(0, uncorrectedErrors) / elapsedMinutes;
  return round2(Math.max(0, gross - errorPenalty));
}

export function calculateCpm(correctChars: number, elapsedMs: number): number {
  if (elapsedMs <= 0 || correctChars <= 0) return 0;
  const elapsedMinutes = elapsedMs / 60000;
  return round2(correctChars / elapsedMinutes);
}

export function calculateAccuracy(correctCount: number, totalCount: number): number {
  if (totalCount <= 0) return 100;
  const ratio = Math.max(0, Math.min(correctCount, totalCount)) / totalCount;
  return round2(ratio * 100);
}

export function calculateErrorRate(incorrectCount: number, totalCount: number): number {
  if (totalCount <= 0) return 0;
  const ratio = Math.max(0, Math.min(incorrectCount, totalCount)) / totalCount;
  return round2(ratio * 100);
}

export function calculateConsistency(samples: WpmSample[]): number {
  const values = samples.map((s) => s.grossWpm).filter((v) => Number.isFinite(v) && v >= 0);
  if (values.length < 2) return values.length === 1 && values[0] > 0 ? 100 : 0;
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  if (mean <= 0) return 0;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  const stdDev = Math.sqrt(variance);
  const cv = (stdDev / mean) * 100;
  return round2(Math.max(0, Math.min(100, 100 - cv)));
}

export interface EvaluatedText {
  correctChars: number;
  uncorrectedErrors: number;
  correctWords: number;
  totalWords: number;
  statuses: CharStatus[];
}

export function evaluateTypedText(target: string, typed: string): EvaluatedText {
  const statuses: CharStatus[] = new Array(target.length);
  let correctChars = 0;
  let uncorrectedErrors = 0;

  for (let i = 0; i < target.length; i++) {
    if (i < typed.length) {
      if (typed[i] === target[i]) {
        statuses[i] = 'correct';
        correctChars++;
      } else {
        statuses[i] = 'incorrect';
        uncorrectedErrors++;
      }
    } else if (i === typed.length) {
      statuses[i] = 'current';
    } else {
      statuses[i] = 'untyped';
    }
  }

  // Count completed words strictly where each word matches target
  const targetWords = target.split(' ');
  const typedWords = typed.split(' ');
  let correctWords = 0;
  const totalWords = typed.trim().length === 0 ? 0 : typedWords.filter((w) => w.length > 0).length;

  const isFullyTyped = typed.length >= target.length;
  for (let i = 0; i < typedWords.length && i < targetWords.length; i++) {
    const isCompletedWord = i < typedWords.length - 1 || isFullyTyped;
    if (isCompletedWord && typedWords[i] === targetWords[i]) {
      correctWords++;
    }
  }

  return {
    correctChars,
    uncorrectedErrors,
    correctWords,
    totalWords,
    statuses,
  };
}

export function computeMetrics(params: {
  targetText: string;
  typedText: string;
  elapsedMs: number;
  totalKeystrokes: number;
  correctKeystrokes: number;
  incorrectKeystrokes: number;
  samples: WpmSample[];
}): TypingMetrics {
  const {
    targetText,
    typedText,
    elapsedMs,
    totalKeystrokes,
    correctKeystrokes,
    incorrectKeystrokes,
    samples,
  } = params;

  const evalResult = evaluateTypedText(targetText, typedText);
  const effectiveChars = typedText.length;
  const effectiveKeystrokes = Math.max(totalKeystrokes, effectiveChars);
  const effectiveCorrect = totalKeystrokes > 0 ? correctKeystrokes : evalResult.correctChars;
  const effectiveIncorrect = totalKeystrokes > 0 ? incorrectKeystrokes : evalResult.uncorrectedErrors;

  const grossWpm = calculateGrossWpm(effectiveChars, elapsedMs);
  const netWpm = calculateNetWpm(effectiveChars, evalResult.uncorrectedErrors, elapsedMs);
  const cpm = calculateCpm(evalResult.correctChars, elapsedMs);
  const accuracy = calculateAccuracy(effectiveCorrect, effectiveKeystrokes);
  const errorRate = calculateErrorRate(effectiveIncorrect, effectiveKeystrokes);
  const consistency = calculateConsistency(samples);

  return {
    grossWpm,
    netWpm,
    cpm,
    accuracy,
    errorRate,
    consistency,
    correctChars: evalResult.correctChars,
    incorrectChars: effectiveIncorrect,
    uncorrectedErrors: evalResult.uncorrectedErrors,
    totalCharsTyped: effectiveChars,
    totalKeystrokes: effectiveKeystrokes,
    correctWords: evalResult.correctWords,
    totalWords: evalResult.totalWords,
    elapsedMs,
  };
}

/**
 * Filter out non-typing modifier keys, function keys, navigation keys, IME markers, and shortcuts.
 */
export function isPrintableTypingKey(event: {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  isComposing?: boolean;
}): boolean {
  if (event.isComposing) return false;
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  if (event.key === 'Unidentified' || event.key === 'Process' || event.key === 'Dead') return false;
  if (event.key === 'Enter') return true;
  if (event.key.length === 1) return true;
  return false;
}

/**
 * Compute diff between previous and next input values for mobile soft keyboards
 * (Android Gboard / Samsung Keyboard / iOS Safari IME) where keydown sends "Unidentified"
 * and text changes arrive through onChange/input events.
 */
export function diffTypedInput(
  prev: string,
  rawNext: string,
  maxLength: number
): {
  kind: 'noop' | 'delete' | 'insert' | 'replace';
  nextValue: string;
  inserted: string;
  startIndex: number;
  deletedCount: number;
} {
  const normalizedNext = rawNext.replace(/\r\n?/g, '\n');
  const clampedNext = normalizedNext.slice(0, Math.max(0, maxLength));

  if (clampedNext === prev) {
    return { kind: 'noop', nextValue: prev, inserted: '', startIndex: prev.length, deletedCount: 0 };
  }

  // Fast path: pure append (normal single-char or swipe-typed word)
  if (clampedNext.startsWith(prev)) {
    const inserted = clampedNext.slice(prev.length);
    return { kind: 'insert', nextValue: clampedNext, inserted, startIndex: prev.length, deletedCount: 0 };
  }

  // Fast path: pure backspace from end
  if (prev.startsWith(clampedNext)) {
    return {
      kind: 'delete',
      nextValue: clampedNext,
      inserted: '',
      startIndex: clampedNext.length,
      deletedCount: prev.length - clampedNext.length,
    };
  }

  // General case: autocorrect or mid-buffer replacement
  let prefixLen = 0;
  const minLen = Math.min(prev.length, clampedNext.length);
  while (prefixLen < minLen && prev[prefixLen] === clampedNext[prefixLen]) {
    prefixLen++;
  }
  const inserted = clampedNext.slice(prefixLen);
  return {
    kind: inserted.length > 0 ? 'replace' : 'delete',
    nextValue: clampedNext,
    inserted,
    startIndex: prefixLen,
    deletedCount: Math.max(0, prev.length - prefixLen),
  };
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Compute server-side anti-cheat plausibility flags for submitted typing runs.
 */
export function validatePlausibleMetrics(params: {
  grossWpm: number;
  netWpm: number;
  elapsedMs: number;
  typedLength: number;
  targetDurationSeconds: number;
}): { valid: boolean; reason?: string } {
  const { grossWpm, netWpm, elapsedMs, typedLength, targetDurationSeconds } = params;

  if (typedLength < 5) {
    return { valid: false, reason: 'Insufficient characters typed.' };
  }
  if (elapsedMs < 1500) {
    return { valid: false, reason: 'Test duration too short.' };
  }
  if (grossWpm > 320 || netWpm > 300) {
    return { valid: false, reason: 'Submitted speed exceeds plausible human limits.' };
  }
  if (targetDurationSeconds > 0 && elapsedMs < targetDurationSeconds * 1000 * 0.8) {
    // Allow early completion only if the user likely finished a short passage
    return { valid: false, reason: 'Elapsed time is shorter than the target duration.' };
  }
  return { valid: true };
}
