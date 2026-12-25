import type { GameModeId } from '@/types';

export interface GameModeDefinition {
  id: GameModeId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  rules: string[];
  scoringFormula: string;
  supportsDuration: boolean;
  defaultDuration: 15 | 30 | 60 | 120 | 0;
  mistakeLimit?: number;
  leaderboardEligible: boolean;
  accent: string;
  badge: string;
  icon: string;
}

export const GAME_MODES: Record<GameModeId, GameModeDefinition> = {
  'time-attack': {
    id: 'time-attack',
    name: 'Time Attack',
    shortName: 'Time Attack',
    tagline: 'Outrun the clock at maximum velocity',
    description:
      'Type as many words as possible before the countdown hits zero. Built for pure speed benchmarking and leaderboard runs.',
    rules: [
      'Timer begins on your first valid keystroke.',
      'Choose 15s, 30s, 60s, 120s, or a custom duration.',
      'Backspace lets you fix mistakes to protect Net WPM.',
      'Run ends automatically when time expires.',
    ],
    scoringFormula: 'Score = Net WPM × (Accuracy / 100) × 10',
    supportsDuration: true,
    defaultDuration: 60,
    leaderboardEligible: true,
    accent: '#8b5cf6',
    badge: 'Ranked',
    icon: 'Timer',
  },
  'word-rush': {
    id: 'word-rush',
    name: 'Word Rush',
    shortName: 'Word Rush',
    tagline: 'Rapid-fire words streaming without pause',
    description:
      'An endless cascade of randomized vocabulary tests your burst speed, recognition, and flow state.',
    rules: [
      'Fresh randomized word streams replenish automatically.',
      'Keep momentum high across rapid transitions.',
      'Combo multiplier climbs for consecutive flawless words.',
      'Leaderboard eligible for timed runs.',
    ],
    scoringFormula: 'Score = Net WPM × 12 + Correct Words × 4 + Max Streak × 8',
    supportsDuration: true,
    defaultDuration: 30,
    leaderboardEligible: true,
    accent: '#3b82f6',
    badge: 'Fast',
    icon: 'Zap',
  },
  accuracy: {
    id: 'accuracy',
    name: 'Accuracy Challenge',
    shortName: 'Accuracy',
    tagline: 'Every single keystroke counts',
    description:
      'Precision rules here. Accuracy is heavily rewarded while every mistake deducts directly from your final rating.',
    rules: [
      'High-precision passages test control over speed.',
      'Mistakes heavily penalize your final score.',
      'Aim for 98%+ accuracy for bonus XP multipliers.',
      'Finish the passage or beat the clock.',
    ],
    scoringFormula: 'Score = (Accuracy² / 100) × Net WPM − Mistakes × 25',
    supportsDuration: true,
    defaultDuration: 60,
    leaderboardEligible: true,
    accent: '#22c55e',
    badge: 'Precision',
    icon: 'Target',
  },
  paragraph: {
    id: 'paragraph',
    name: 'Paragraph Challenge',
    shortName: 'Paragraph',
    tagline: 'Master real-world prose and punctuation',
    description:
      'Type curated long-form passages covering technology, science, design, and literature to build sustained rhythm.',
    rules: [
      'Complete the entire curated passage from start to finish.',
      'Includes natural punctuation, capitalization, and cadence.',
      'Measures endurance and typing consistency across sentences.',
      'Ranked by Net WPM and Accuracy.',
    ],
    scoringFormula: 'Score = Net WPM × 10 + Consistency × 5',
    supportsDuration: false,
    defaultDuration: 0,
    leaderboardEligible: true,
    accent: '#a855f7',
    badge: 'Prose',
    icon: 'AlignLeft',
  },
  zen: {
    id: 'zen',
    name: 'Zen Mode',
    shortName: 'Zen',
    tagline: 'No clock. No pressure. Pure rhythm.',
    description:
      'Relaxed unlimited typing environment designed for mindful practice, warmups, and building smooth muscle memory.',
    rules: [
      'No countdown timer and no failure condition.',
      'Type as slowly or quickly as you like.',
      'Click Finish anytime to inspect your full analytics.',
      'Still awards practice XP (unranked on global boards).',
    ],
    scoringFormula: 'Practice Mode — Unranked (Focus on Consistency)',
    supportsDuration: false,
    defaultDuration: 0,
    leaderboardEligible: false,
    accent: '#06b6d4',
    badge: 'Unranked',
    icon: 'Wind',
  },
  survival: {
    id: 'survival',
    name: 'Survival Mode',
    shortName: 'Survival',
    tagline: 'Three strikes and you are out',
    description:
      'Push as far as you can with a strict 5-mistake life pool. Each wrong keystroke costs a heart—stay locked in.',
    rules: [
      'You start with 5 lives (mistake limit: 5).',
      'Every incorrect character deducts 1 life.',
      'Survive as many words as possible without running out.',
      'Test ends immediately when lives hit zero.',
    ],
    scoringFormula: 'Score = Words Survived × 35 + Net WPM × 8 + Remaining Lives × 100',
    supportsDuration: false,
    defaultDuration: 0,
    mistakeLimit: 5,
    leaderboardEligible: true,
    accent: '#f43f5e',
    badge: 'Hardcore',
    icon: 'HeartPulse',
  },
  custom: {
    id: 'custom',
    name: 'Custom Practice',
    shortName: 'Custom',
    tagline: 'Bring your own text, code, or scripts',
    description:
      'Paste articles, documentation, speech notes, or source code snippets to drill exactly what matters to you.',
    rules: [
      'Paste any custom text between 10 and 4,000 characters.',
      'Optional timer or full-passage completion mode.',
      'Tracks full WPM, accuracy, and weak-key diagnostics.',
      'Custom texts are local practice and not ranked globally.',
    ],
    scoringFormula: 'Practice Mode — Full diagnostics enabled',
    supportsDuration: false,
    defaultDuration: 0,
    leaderboardEligible: false,
    accent: '#f59e0b',
    badge: 'Studio',
    icon: 'FileCode2',
  },
};

export const GAME_MODE_LIST: GameModeDefinition[] = Object.values(GAME_MODES);

export function calculateModeScore(
  mode: GameModeId,
  params: {
    netWpm: number;
    accuracy: number;
    consistency: number;
    correctWords: number;
    mistakes: number;
    remainingLives?: number;
  }
): number {
  const { netWpm, accuracy, consistency, correctWords, mistakes, remainingLives = 0 } = params;
  switch (mode) {
    case 'time-attack':
      return Math.max(0, Math.round(netWpm * (accuracy / 100) * 10));
    case 'word-rush':
      return Math.max(0, Math.round(netWpm * 12 + correctWords * 4));
    case 'accuracy':
      return Math.max(0, Math.round((accuracy * accuracy) / 100 * netWpm - mistakes * 25));
    case 'paragraph':
      return Math.max(0, Math.round(netWpm * 10 + consistency * 5));
    case 'survival':
      return Math.max(0, Math.round(correctWords * 35 + netWpm * 8 + remainingLives * 100));
    case 'zen':
    case 'custom':
    default:
      return Math.max(0, Math.round(netWpm * 5 + accuracy * 2));
  }
}
