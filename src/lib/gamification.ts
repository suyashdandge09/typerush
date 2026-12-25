import type {
  AchievementDefinition,
  DailyChallenge,
  GameModeId,
  TypingTestRecord,
  UserAchievementState,
  UserStats,
} from '@/types';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  { id: 'first_run', title: 'First Keystroke', description: 'Complete your first verified typing test.', category: 'mastery', rarity: 'common', icon: 'Sparkles', xpReward: 50, criteria: { type: 'total_tests', value: 1 }, sortOrder: 1 },
  { id: 'speed_40', title: 'Warming Up', description: 'Reach 40 Net WPM in a completed test.', category: 'speed', rarity: 'common', icon: 'Gauge', xpReward: 75, criteria: { type: 'net_wpm', value: 40 }, sortOrder: 2 },
  { id: 'speed_60', title: 'Flow State', description: 'Reach 60 Net WPM in a completed test.', category: 'speed', rarity: 'common', icon: 'Zap', xpReward: 125, criteria: { type: 'net_wpm', value: 60 }, sortOrder: 3 },
  { id: 'speed_80', title: 'Velocity Surge', description: 'Reach 80 Net WPM in a completed test.', category: 'speed', rarity: 'rare', icon: 'Flame', xpReward: 225, criteria: { type: 'net_wpm', value: 80 }, sortOrder: 4 },
  { id: 'speed_100', title: 'Triple Digits', description: 'Break the 100 Net WPM barrier.', category: 'speed', rarity: 'epic', icon: 'Rocket', xpReward: 400, criteria: { type: 'net_wpm', value: 100 }, sortOrder: 5 },
  { id: 'speed_130', title: 'Lightning Hands', description: 'Achieve an astonishing 130 Net WPM.', category: 'speed', rarity: 'legendary', icon: 'Crown', xpReward: 750, criteria: { type: 'net_wpm', value: 130 }, sortOrder: 6 },
  { id: 'acc_95', title: 'Sharp Focus', description: 'Finish a test with at least 95% accuracy.', category: 'accuracy', rarity: 'common', icon: 'Target', xpReward: 80, criteria: { type: 'accuracy', value: 95 }, sortOrder: 7 },
  { id: 'acc_98', title: 'Precision Engine', description: 'Finish a test with at least 98% accuracy.', category: 'accuracy', rarity: 'rare', icon: 'Crosshair', xpReward: 175, criteria: { type: 'accuracy', value: 98 }, sortOrder: 8 },
  { id: 'acc_100', title: 'Flawless Run', description: 'Complete a full test with 100% accuracy.', category: 'accuracy', rarity: 'epic', icon: 'ShieldCheck', xpReward: 350, criteria: { type: 'accuracy', value: 100 }, sortOrder: 9 },
  { id: 'consistency_85', title: 'Metronome', description: 'Maintain 85%+ typing consistency across a test.', category: 'consistency', rarity: 'rare', icon: 'Activity', xpReward: 180, criteria: { type: 'consistency', value: 85 }, sortOrder: 10 },
  { id: 'consistency_92', title: 'Clockwork Rhythm', description: 'Achieve 92%+ typing consistency.', category: 'consistency', rarity: 'epic', icon: 'Waves', xpReward: 320, criteria: { type: 'consistency', value: 92 }, sortOrder: 11 },
  { id: 'tests_10', title: 'Dedicated Racer', description: 'Complete 10 typing tests.', category: 'endurance', rarity: 'common', icon: 'Repeat', xpReward: 120, criteria: { type: 'total_tests', value: 10 }, sortOrder: 12 },
  { id: 'tests_50', title: 'Keyboard Veteran', description: 'Complete 50 typing tests.', category: 'endurance', rarity: 'rare', icon: 'Award', xpReward: 300, criteria: { type: 'total_tests', value: 50 }, sortOrder: 13 },
  { id: 'words_1000', title: 'Thousand Club', description: 'Type 1,000 total words across your tests.', category: 'endurance', rarity: 'rare', icon: 'BookOpen', xpReward: 220, criteria: { type: 'total_words', value: 1000 }, sortOrder: 14 },
  { id: 'streak_3', title: 'Sparking Momentum', description: 'Practice for 3 consecutive days.', category: 'streak', rarity: 'common', icon: 'Calendar', xpReward: 120, criteria: { type: 'streak', value: 3 }, sortOrder: 15 },
  { id: 'streak_7', title: 'Unstoppable Week', description: 'Maintain a 7-day typing streak.', category: 'streak', rarity: 'rare', icon: 'CalendarCheck', xpReward: 280, criteria: { type: 'streak', value: 7 }, sortOrder: 16 },
  { id: 'modes_5', title: 'All-Rounder', description: 'Complete tests in 5 different game modes.', category: 'mastery', rarity: 'rare', icon: 'Gamepad2', xpReward: 250, criteria: { type: 'unique_modes', value: 5 }, sortOrder: 17 },
  { id: 'race_win_1', title: 'First Victory', description: 'Win your first multiplayer typing race.', category: 'multiplayer', rarity: 'epic', icon: 'Trophy', xpReward: 300, criteria: { type: 'races_won', value: 1 }, sortOrder: 18 },
];

/**
 * XP required to advance from level N to N + 1.
 */
export function xpForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(150 + (safeLevel - 1) * 90 + Math.pow(safeLevel - 1, 1.4) * 35);
}

export function getLevelFromXp(totalXp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level++;
  }
  const needed = xpForLevel(level);
  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progressPercent: Math.min(100, Math.round((remaining / needed) * 100)),
  };
}

export function calculateTestXp(params: {
  netWpm: number;
  accuracy: number;
  durationSeconds: number;
  mode: GameModeId;
  isPersonalBest: boolean;
  currentStreak: number;
}): number {
  const { netWpm, accuracy, durationSeconds, mode, isPersonalBest, currentStreak } = params;
  const base = Math.max(12, Math.round(durationSeconds * 0.8 + netWpm * 0.6));
  const accuracyMultiplier = accuracy >= 99 ? 1.35 : accuracy >= 96 ? 1.2 : accuracy >= 92 ? 1.05 : 0.85;
  const modeMultiplier = mode === 'zen' || mode === 'custom' ? 0.65 : mode === 'survival' ? 1.2 : 1.0;
  const streakBonus = Math.min(25, currentStreak * 3);
  const pbBonus = isPersonalBest ? 40 : 0;
  return Math.round(base * accuracyMultiplier * modeMultiplier + streakBonus + pbBonus);
}

export function computeNextStreak(
  lastActiveDate: string | null,
  currentStreak: number,
  longestStreak: number,
  todayIso?: string
): { currentStreak: number; longestStreak: number; lastActiveDate: string } {
  const today = todayIso ?? new Date().toISOString().slice(0, 10);
  if (!lastActiveDate) {
    return { currentStreak: 1, longestStreak: Math.max(longestStreak, 1), lastActiveDate: today };
  }
  if (lastActiveDate === today) {
    return {
      currentStreak: Math.max(1, currentStreak),
      longestStreak: Math.max(longestStreak, currentStreak, 1),
      lastActiveDate: today,
    };
  }
  const yesterday = new Date(new Date(today + 'T00:00:00Z').getTime() - 86400000)
    .toISOString()
    .slice(0, 10);
  const next = lastActiveDate === yesterday ? currentStreak + 1 : 1;
  return {
    currentStreak: next,
    longestStreak: Math.max(longestStreak, next),
    lastActiveDate: today,
  };
}

export function evaluateAchievements(params: {
  stats: UserStats;
  tests: TypingTestRecord[];
  longestStreak: number;
  unlockedMap: Record<string, string>;
}): { states: UserAchievementState[]; newlyUnlocked: AchievementDefinition[] } {
  const { stats, tests, longestStreak, unlockedMap } = params;
  const uniqueModes = new Set(tests.map((t) => t.mode)).size;
  const bestAccuracyInTests = tests.reduce((m, t) => Math.max(m, t.accuracy), stats.bestAccuracy);
  const bestConsistencyInTests = tests.reduce((m, t) => Math.max(m, t.consistency), 0);

  const newlyUnlocked: AchievementDefinition[] = [];
  const states: UserAchievementState[] = ACHIEVEMENTS.map((def) => {
    let currentValue = 0;
    switch (def.criteria.type) {
      case 'total_tests':
        currentValue = stats.totalTests;
        break;
      case 'net_wpm':
        currentValue = Math.round(stats.bestNetWpm);
        break;
      case 'accuracy':
        currentValue = Math.round(bestAccuracyInTests);
        break;
      case 'consistency':
        currentValue = Math.round(bestConsistencyInTests);
        break;
      case 'total_words':
        currentValue = stats.totalWords;
        break;
      case 'streak':
        currentValue = longestStreak;
        break;
      case 'unique_modes':
        currentValue = uniqueModes;
        break;
      case 'races_won':
        currentValue = stats.racesWon;
        break;
    }

    const alreadyUnlocked = Boolean(unlockedMap[def.id]);
    const meetsCriteria = currentValue >= def.criteria.value;
    if (!alreadyUnlocked && meetsCriteria) {
      newlyUnlocked.push(def);
    }

    return {
      ...def,
      unlocked: alreadyUnlocked || meetsCriteria,
      unlockedAt: unlockedMap[def.id],
      progress: Math.min(100, Math.round((currentValue / def.criteria.value) * 100)),
      currentValue,
    };
  });

  return { states, newlyUnlocked };
}

export function getDailyChallenges(
  todayTests: TypingTestRecord[],
  dateIso = new Date().toISOString().slice(0, 10)
): DailyChallenge[] {
  const completedCount = todayTests.length;
  const wordsToday = todayTests.reduce((sum, t) => sum + t.totalWords, 0);
  const bestWpmToday = todayTests.reduce((max, t) => Math.max(max, Math.round(t.netWpm)), 0);
  const bestAccToday = todayTests.reduce((max, t) => Math.max(max, Math.round(t.accuracy)), 0);

  return [
    {
      id: 'daily-tests-3',
      challengeDate: dateIso,
      title: 'Triple Session',
      description: 'Complete 3 typing tests today.',
      metric: 'tests',
      targetValue: 3,
      xpReward: 90,
      progress: Math.min(3, completedCount),
      completed: completedCount >= 3,
    },
    {
      id: 'daily-words-150',
      challengeDate: dateIso,
      title: 'Word Sprint',
      description: 'Type at least 150 words across today’s runs.',
      metric: 'words',
      targetValue: 150,
      xpReward: 110,
      progress: Math.min(150, wordsToday),
      completed: wordsToday >= 150,
    },
    {
      id: 'daily-acc-96',
      challengeDate: dateIso,
      title: 'Clean Execution',
      description: 'Finish any test with 96%+ accuracy today.',
      metric: 'accuracy',
      targetValue: 96,
      xpReward: 100,
      progress: Math.min(96, bestAccToday),
      completed: bestAccToday >= 96,
    },
    {
      id: 'daily-wpm-65',
      challengeDate: dateIso,
      title: 'Pace Keeper',
      description: 'Hit 65+ Net WPM in a single test today.',
      metric: 'wpm',
      targetValue: 65,
      xpReward: 130,
      progress: Math.min(65, bestWpmToday),
      completed: bestWpmToday >= 65,
    },
  ];
}
