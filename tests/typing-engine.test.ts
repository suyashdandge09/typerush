import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAccuracy,
  calculateConsistency,
  calculateCpm,
  calculateErrorRate,
  calculateGrossWpm,
  calculateNetWpm,
  computeMetrics,
  diffTypedInput,
  evaluateTypedText,
  isPrintableTypingKey,
  validatePlausibleMetrics,
} from '../src/lib/typing-engine.ts';

describe('TypeRush Typing Engine', () => {
  it('calculates Gross WPM accurately and guards divide-by-zero', () => {
    assert.equal(calculateGrossWpm(0, 60000), 0);
    assert.equal(calculateGrossWpm(300, 0), 0);
    // 300 chars / 5 = 60 words in 1 min => 60 WPM
    assert.equal(calculateGrossWpm(300, 60000), 60);
    // 150 chars / 5 = 30 words in 0.5 min => 60 WPM
    assert.equal(calculateGrossWpm(150, 30000), 60);
  });

  it('calculates Net WPM accounting for uncorrected errors', () => {
    assert.equal(calculateNetWpm(300, 0, 60000), 60);
    // 60 gross - 5 errors / 1 min = 55 net WPM
    assert.equal(calculateNetWpm(300, 5, 60000), 55);
    // Never goes below 0
    assert.equal(calculateNetWpm(20, 50, 60000), 0);
  });

  it('calculates CPM, Accuracy, and Error Rate safely', () => {
    assert.equal(calculateCpm(240, 60000), 240);
    assert.equal(calculateAccuracy(0, 0), 100);
    assert.equal(calculateAccuracy(95, 100), 95);
    assert.equal(calculateErrorRate(0, 0), 0);
    assert.equal(calculateErrorRate(5, 100), 5);
  });

  it('calculates consistency from WPM samples', () => {
    assert.equal(calculateConsistency([]), 0);
    assert.equal(
      calculateConsistency([
        { second: 1, grossWpm: 60, netWpm: 60, errors: 0, accuracy: 100 },
        { second: 2, grossWpm: 60, netWpm: 60, errors: 0, accuracy: 100 },
        { second: 3, grossWpm: 60, netWpm: 60, errors: 0, accuracy: 100 },
      ]),
      100
    );
    const variable = calculateConsistency([
      { second: 1, grossWpm: 20, netWpm: 20, errors: 0, accuracy: 100 },
      { second: 2, grossWpm: 80, netWpm: 80, errors: 0, accuracy: 100 },
    ]);
    assert.ok(variable < 60 && variable >= 0);
  });

  it('evaluates character statuses and correct word count', () => {
    const res = evaluateTypedText('hello world speed', 'hello wxrld ');
    assert.equal(res.correctChars, 11);
    assert.equal(res.uncorrectedErrors, 1);
    assert.equal(res.correctWords, 1); // only "hello" matched exactly
    assert.equal(res.statuses[6], 'correct');
    assert.equal(res.statuses[7], 'incorrect');
    assert.equal(res.statuses[12], 'current');
    assert.equal(res.statuses[13], 'untyped');
  });

  it('filters modifier keys and keyboard shortcuts', () => {
    assert.equal(isPrintableTypingKey({ key: 'a' }), true);
    assert.equal(isPrintableTypingKey({ key: ' ' }), true);
    assert.equal(isPrintableTypingKey({ key: 'Enter' }), true);
    assert.equal(isPrintableTypingKey({ key: 'Shift' }), false);
    assert.equal(isPrintableTypingKey({ key: 'Control' }), false);
    assert.equal(isPrintableTypingKey({ key: 'Tab' }), false);
    assert.equal(isPrintableTypingKey({ key: 'c', ctrlKey: true }), false);
    assert.equal(isPrintableTypingKey({ key: 'v', metaKey: true }), false);
    assert.equal(isPrintableTypingKey({ key: 'f', altKey: true }), false);
    assert.equal(isPrintableTypingKey({ key: 'Unidentified' }), false);
    assert.equal(isPrintableTypingKey({ key: 'Process' }), false);
    assert.equal(isPrintableTypingKey({ key: 'a', isComposing: true }), false);
  });

  it('diffs mobile soft keyboard IME input accurately', () => {
    const single = diffTypedInput('he', 'hel', 10);
    assert.equal(single.kind, 'insert');
    assert.equal(single.inserted, 'l');

    const swipe = diffTypedInput('hello ', 'hello world', 20);
    assert.equal(swipe.kind, 'insert');
    assert.equal(swipe.inserted, 'world');

    const del = diffTypedInput('hello', 'hell', 20);
    assert.equal(del.kind, 'delete');
    assert.equal(del.deletedCount, 1);

    const replace = diffTypedInput('hte', 'the', 20);
    assert.equal(replace.kind, 'replace');
    assert.equal(replace.startIndex, 0);
    assert.equal(replace.inserted, 'the');
  });

  it('rejects implausible anti-cheat submissions', () => {
    assert.equal(
      validatePlausibleMetrics({
        grossWpm: 420,
        netWpm: 410,
        elapsedMs: 60000,
        typedLength: 2100,
        targetDurationSeconds: 60,
      }).valid,
      false
    );
    assert.equal(
      validatePlausibleMetrics({
        grossWpm: 82,
        netWpm: 80,
        elapsedMs: 60000,
        typedLength: 410,
        targetDurationSeconds: 60,
      }).valid,
      true
    );
  });

  it('computes full metrics bundle cleanly', () => {
    const m = computeMetrics({
      targetText: 'quick brown fox jumps over',
      typedText: 'quick brown fox jumps over',
      elapsedMs: 30000,
      totalKeystrokes: 26,
      correctKeystrokes: 26,
      incorrectKeystrokes: 0,
      samples: [
        { second: 15, grossWpm: 10.4, netWpm: 10.4, errors: 0, accuracy: 100 },
        { second: 30, grossWpm: 10.4, netWpm: 10.4, errors: 0, accuracy: 100 },
      ],
    });
    assert.equal(m.accuracy, 100);
    assert.equal(m.errorRate, 0);
    assert.equal(m.correctWords, 5);
    assert.equal(m.uncorrectedErrors, 0);
    assert.equal(m.consistency, 100);
  });
});
