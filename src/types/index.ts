export type GameModeId =
  | 'time-attack'
  | 'word-rush'
  | 'accuracy'
  | 'paragraph'
  | 'zen'
  | 'survival'
  | 'custom';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'code';

export type DurationOption = 15 | 30 | 60 | 120 | 0; // 0 = custom or unlimited

export type CharStatus = 'correct' | 'incorrect' | 'untyped' | 'current';

export type LeaderboardPeriod = 'daily' | 'weekly' | 'monthly' | 'all_time';

export type AchievementCategory =
  | 'speed'
  | 'accuracy'
  | 'consistency'
  | 'endurance'
  | 'streak'
  | 'multiplayer'
  | 'mastery';

export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface WpmSample {
  second: number;
  grossWpm: number;
  netWpm: number;
  errors: number;
  accuracy: number;
}

export interface TypingMetrics {
  grossWpm: number;
  netWpm: number;
  cpm: number;
  accuracy: number;
  errorRate: number;
  consistency: number;
  correctChars: number;
  incorrectChars: number;
  uncorrectedErrors: number;
  totalCharsTyped: number;
  totalKeystrokes: number;
  correctWords: number;
  totalWords: number;
  elapsedMs: number;
}

export interface TypingTestRecord {
  id: string;
  sessionId?: string;
  userId: string;
  mode: GameModeId;
  difficulty: DifficultyLevel;
  passageId: string;
  durationSeconds: number;
  targetDurationSeconds: number;
  grossWpm: number;
  netWpm: number;
  cpm: number;
  accuracy: number;
  consistency: number;
  correctChars: number;
  incorrectChars: number;
  totalChars: number;
  totalWords: number;
  errorRate: number;
  score: number;
  xpEarned: number;
  isPersonalBest: boolean;
  isLeaderboardEligible: boolean;
  keyErrors: Record<string, number>;
  wpmTimeline: WpmSample[];
  createdAt: string;
}

export interface UserPreferences {
  theme: 'dark' | 'light';
  soundEnabled: boolean;
  soundVolume: number; // 0..1
  showVirtualKeyboard: boolean;
  showLiveWpm: boolean;
  showLiveTimer: boolean;
  smoothCaret: boolean;
  caretStyle: 'line' | 'block' | 'underline';
  fontSize: 'sm' | 'md' | 'lg' | 'xl';
  glowIntensity: 'subtle' | 'balanced' | 'high';
  reducedMotion: boolean;
  defaultMode: GameModeId;
  defaultDuration: 15 | 30 | 60 | 120;
  defaultDifficulty: DifficultyLevel;
  includePunctuation: boolean;
  includeNumbers: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  bio: string;
  avatarColor: string;
  countryCode: string | null;
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  preferences: UserPreferences;
  isPublic: boolean;
  createdAt: string;
}

export interface UserStats {
  totalTests: number;
  totalTimeSeconds: number;
  totalWords: number;
  totalCharacters: number;
  bestNetWpm: number;
  bestGrossWpm: number;
  bestAccuracy: number;
  avgNetWpm: number;
  avgAccuracy: number;
  avgConsistency: number;
  racesPlayed: number;
  racesWon: number;
  keyErrors: Record<string, number>;
}

export interface PersonalBest {
  mode: GameModeId;
  targetDurationSeconds: number;
  testId?: string;
  netWpm: number;
  grossWpm: number;
  accuracy: number;
  consistency: number;
  achievedAt: string;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  icon: string;
  xpReward: number;
  criteria: {
    type:
      | 'total_tests'
      | 'net_wpm'
      | 'accuracy'
      | 'consistency'
      | 'total_words'
      | 'streak'
      | 'unique_modes'
      | 'races_won';
    value: number;
  };
  sortOrder: number;
}

export interface UserAchievementState extends AchievementDefinition {
  unlocked: boolean;
  unlockedAt?: string;
  progress: number; // 0..100
  currentValue: number;
}

export interface DailyChallenge {
  id: string;
  challengeDate: string;
  title: string;
  description: string;
  metric: 'tests' | 'words' | 'wpm' | 'accuracy';
  targetValue: number;
  xpReward: number;
  progress: number;
  completed: boolean;
  completedAt?: string;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  displayName: string;
  avatarColor: string;
  level: number;
  netWpm: number;
  grossWpm: number;
  accuracy: number;
  consistency: number;
  mode: GameModeId;
  durationSeconds: number;
  targetDurationSeconds: number;
  achievedAt: string;
}

export interface RaceParticipant {
  roomId: string;
  userId: string;
  displayName: string;
  avatarColor: string;
  isReady: boolean;
  isBot?: boolean;
  progress: number; // 0..100
  netWpm: number;
  accuracy: number;
  charsTyped: number;
  finishedAt?: string | null;
  placement?: number | null;
}

export interface RaceRoom {
  id: string;
  code: string;
  hostId: string;
  name: string;
  passageId: string;
  passageText: string;
  difficulty: DifficultyLevel;
  maxPlayers: number;
  isPrivate: boolean;
  status: 'lobby' | 'countdown' | 'racing' | 'finished';
  countdownStartsAt?: string | null;
  startedAt?: string | null;
  finishedAt?: string | null;
  participants: RaceParticipant[];
  createdAt: string;
  isLocalSimulation?: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  soundEnabled: true,
  soundVolume: 0.35,
  showVirtualKeyboard: true,
  showLiveWpm: true,
  showLiveTimer: true,
  smoothCaret: true,
  caretStyle: 'line',
  fontSize: 'lg',
  glowIntensity: 'balanced',
  reducedMotion: false,
  defaultMode: 'time-attack',
  defaultDuration: 60,
  defaultDifficulty: 'medium',
  includePunctuation: false,
  includeNumbers: false,
};
