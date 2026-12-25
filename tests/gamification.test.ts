import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTestXp,
  computeNextStreak,
  evaluateAchievements,
  getLevelFromXp,
} from '../src/lib/gamification.ts';
import { getPassageById, getPassageForMode } from '../src/lib/passages.ts';

describe('TypeRush Gamification & Passages', () => {
  it('computes level progression consistently', () => {
    const lvl1 = getLevelFromXp(0);
    assert.equal(lvl1.level, 1);
    assert.equal(lvl1.progressPercent, 0);

    const lvlHigher = getLevelFromXp(2500);
    assert.ok(lvlHigher.level > 1);
    assert.ok(lvlHigher.progressPercent >= 0 && lvlHigher.progressPercent <= 100);
  });

  it('computes XP rewards with accuracy and PB bonuses', () => {
    const normal = calculateTestXp({
      netWpm: 60,
      accuracy: 92,
      durationSeconds: 60,
      mode: 'time-attack',
      isPersonalBest: false,
      currentStreak: 1,
    });
    const pbPerfect = calculateTestXp({
      netWpm: 90,
      accuracy: 100,
      durationSeconds: 60,
      mode: 'time-attack',
      isPersonalBest: true,
      currentStreak: 5,
    });
    assert.ok(pbPerfect > normal);
  });

  it('updates streaks correctly for same-day, consecutive, and broken days', () => {
    const first = computeNextStreak(null, 0, 0, '2026-12-25');
    assert.equal(first.currentStreak, 1);

    const sameDay = computeNextStreak('2026-12-25', 3, 5, '2026-12-25');
    assert.equal(sameDay.currentStreak, 3);
    assert.equal(sameDay.longestStreak, 5);

    const nextDay = computeNextStreak('2026-12-24', 3, 3, '2026-12-25');
    assert.equal(nextDay.currentStreak, 4);
    assert.equal(nextDay.longestStreak, 4);

    const broken = computeNextStreak('2026-12-20', 7, 7, '2026-12-25');
    assert.equal(broken.currentStreak, 1);
    assert.equal(broken.longestStreak, 7);
  });

  it('unlocks achievements from real user stats', () => {
    const { newlyUnlocked } = evaluateAchievements({
      stats: {
        totalTests: 1,
        totalTimeSeconds: 60,
        totalWords: 65,
        totalCharacters: 325,
        bestNetWpm: 65,
        bestGrossWpm: 67,
        bestAccuracy: 98,
        avgNetWpm: 65,
        avgAccuracy: 98,
        avgConsistency: 90,
        racesPlayed: 0,
        racesWon: 0,
        keyErrors: {},
      },
      tests: [],
      longestStreak: 1,
      unlockedMap: {},
    });
    const ids = newlyUnlocked.map((a) => a.id);
    assert.ok(ids.includes('first_run'));
    assert.ok(ids.includes('speed_40'));
    assert.ok(ids.includes('speed_60'));
    assert.ok(ids.includes('acc_95'));
    assert.ok(ids.includes('acc_98'));
    assert.ok(!ids.includes('speed_100'));
  });

  it('reconstructs deterministic seeded stream passages by ID', () => {
    const p1 = getPassageForMode({
      mode: 'time-attack',
      difficulty: 'medium',
      durationSeconds: 30,
      includePunctuation: true,
      includeNumbers: false,
      seed: 'unit-test-seed-42',
    });
    const reconstructed = getPassageById(p1.id);
    assert.ok(reconstructed !== null);
    assert.equal(reconstructed?.text, p1.text);
  });
});
