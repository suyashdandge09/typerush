'use client';

import {
  DEFAULT_PREFERENCES,
  type DifficultyLevel,
  type GameModeId,
  type PersonalBest,
  type TypingTestRecord,
  type UserPreferences,
  type UserProfile,
  type UserStats,
} from '@/types';
import {
  calculateTestXp,
  computeNextStreak,
  evaluateAchievements,
  getLevelFromXp,
} from './gamification';
import { calculateModeScore } from './game-modes';
import { round2 } from './typing-engine';

const STORAGE_KEYS = {
  profile: 'typerush_local_profile_v1',
  tests: 'typerush_local_tests_v1',
  achievements: 'typerush_local_achievements_v1',
  personalBests: 'typerush_local_pbs_v1',
  preferences: 'typerush_preferences_v1',
  racesWon: 'typerush_local_races_won_v1',
  racesPlayed: 'typerush_local_races_played_v1',
  accounts: 'typerush_local_accounts_v1',
} as const;

interface LocalAccountRecord {
  id: string;
  email: string;
  passwordHash: string;
  username: string;
  displayName: string;
  createdAt: string;
}

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function readJson<T>(key: string, fallback: T): T {
  if (!canUseStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors cleanly
  }
}

// Lightweight non-cryptographic digest solely for local offline mode demonstration
function localDigest(value: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < value.length; i++) {
    const ch = value.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return ((h1 >>> 0).toString(16) + (h2 >>> 0).toString(16));
}

export function getStoredPreferences(): UserPreferences {
  const saved = readJson<Partial<UserPreferences>>(STORAGE_KEYS.preferences, {});
  return { ...DEFAULT_PREFERENCES, ...saved };
}

export function saveStoredPreferences(prefs: UserPreferences): void {
  writeJson(STORAGE_KEYS.preferences, prefs);
  const profile = getLocalProfile();
  if (profile) {
    saveLocalProfile({ ...profile, preferences: prefs });
  }
}

export function createGuestProfile(): UserProfile {
  return {
    id: 'local-guest',
    username: 'local_player',
    displayName: 'Local Player',
    bio: 'Practicing locally. Connect Supabase or sign in to sync globally.',
    avatarColor: '#8b5cf6',
    countryCode: null,
    xp: 0,
    level: 1,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    preferences: getStoredPreferences(),
    isPublic: false,
    createdAt: new Date().toISOString(),
  };
}

export function getLocalProfile(): UserProfile | null {
  return readJson<UserProfile | null>(STORAGE_KEYS.profile, null);
}

export function saveLocalProfile(profile: UserProfile): void {
  writeJson(STORAGE_KEYS.profile, profile);
}

export function clearLocalProfile(): void {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(STORAGE_KEYS.profile);
}

export function registerLocalAccount(params: {
  email: string;
  password: string;
  username: string;
  displayName: string;
}): { ok: true; profile: UserProfile } | { ok: false; error: string } {
  const accounts = readJson<LocalAccountRecord[]>(STORAGE_KEYS.accounts, []);
  const normalizedEmail = params.email.trim().toLowerCase();
  const normalizedUser = params.username.trim().toLowerCase();

  if (accounts.some((a) => a.email === normalizedEmail)) {
    return { ok: false, error: 'An account with this email already exists in local storage.' };
  }
  if (accounts.some((a) => a.username.toLowerCase() === normalizedUser)) {
    return { ok: false, error: 'That username is already taken locally.' };
  }

  const record: LocalAccountRecord = {
    id: `local-${crypto.randomUUID()}`,
    email: normalizedEmail,
    passwordHash: localDigest(params.password),
    username: params.username.trim(),
    displayName: params.displayName.trim(),
    createdAt: new Date().toISOString(),
  };

  writeJson(STORAGE_KEYS.accounts, [...accounts, record]);

  const profile: UserProfile = {
    id: record.id,
    username: record.username,
    displayName: record.displayName,
    email: record.email,
    bio: '',
    avatarColor: '#8b5cf6',
    countryCode: null,
    xp: 0,
    level: 1,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    preferences: getStoredPreferences(),
    isPublic: true,
    createdAt: record.createdAt,
  };
  saveLocalProfile(profile);
  return { ok: true, profile };
}

export function loginLocalAccount(
  email: string,
  password: string
): { ok: true; profile: UserProfile } | { ok: false; error: string } {
  const accounts = readJson<LocalAccountRecord[]>(STORAGE_KEYS.accounts, []);
  const found = accounts.find((a) => a.email === email.trim().toLowerCase());
  if (!found || found.passwordHash !== localDigest(password)) {
    return { ok: false, error: 'Invalid email or password (local mode).' };
  }
  const existing = getLocalProfile();
  const profile: UserProfile =
    existing && existing.id === found.id
      ? existing
      : {
          id: found.id,
          username: found.username,
          displayName: found.displayName,
          email: found.email,
          bio: existing?.bio ?? '',
          avatarColor: existing?.avatarColor ?? '#8b5cf6',
          countryCode: existing?.countryCode ?? null,
          xp: existing?.xp ?? 0,
          level: existing?.level ?? 1,
          currentStreak: existing?.currentStreak ?? 0,
          longestStreak: existing?.longestStreak ?? 0,
          lastActiveDate: existing?.lastActiveDate ?? null,
          preferences: getStoredPreferences(),
          isPublic: true,
          createdAt: found.createdAt,
        };
  saveLocalProfile(profile);
  return { ok: true, profile };
}

export function getLocalTests(): TypingTestRecord[] {
  return readJson<TypingTestRecord[]>(STORAGE_KEYS.tests, []);
}

export function getLocalAchievementsMap(): Record<string, string> {
  return readJson<Record<string, string>>(STORAGE_KEYS.achievements, {});
}

export function getLocalPersonalBests(): PersonalBest[] {
  return readJson<PersonalBest[]>(STORAGE_KEYS.personalBests, []);
}

export function computeStatsFromTests(tests: TypingTestRecord[]): UserStats {
  const racesPlayed = readJson<number>(STORAGE_KEYS.racesPlayed, 0);
  const racesWon = readJson<number>(STORAGE_KEYS.racesWon, 0);

  if (tests.length === 0) {
    return {
      totalTests: 0,
      totalTimeSeconds: 0,
      totalWords: 0,
      totalCharacters: 0,
      bestNetWpm: 0,
      bestGrossWpm: 0,
      bestAccuracy: 0,
      avgNetWpm: 0,
      avgAccuracy: 0,
      avgConsistency: 0,
      racesPlayed,
      racesWon,
      keyErrors: {},
    };
  }

  const keyErrors: Record<string, number> = {};
  let totalTimeSeconds = 0;
  let totalWords = 0;
  let totalCharacters = 0;
  let bestNetWpm = 0;
  let bestGrossWpm = 0;
  let bestAccuracy = 0;
  let sumNetWpm = 0;
  let sumAcc = 0;
  let sumCons = 0;

  for (const t of tests) {
    totalTimeSeconds += t.durationSeconds;
    totalWords += t.totalWords;
    totalCharacters += t.totalChars;
    bestNetWpm = Math.max(bestNetWpm, t.netWpm);
    bestGrossWpm = Math.max(bestGrossWpm, t.grossWpm);
    bestAccuracy = Math.max(bestAccuracy, t.accuracy);
    sumNetWpm += t.netWpm;
    sumAcc += t.accuracy;
    sumCons += t.consistency;
    for (const [k, v] of Object.entries(t.keyErrors ?? {})) {
      keyErrors[k] = (keyErrors[k] ?? 0) + v;
    }
  }

  return {
    totalTests: tests.length,
    totalTimeSeconds: Math.round(totalTimeSeconds),
    totalWords,
    totalCharacters,
    bestNetWpm: round2(bestNetWpm),
    bestGrossWpm: round2(bestGrossWpm),
    bestAccuracy: round2(bestAccuracy),
    avgNetWpm: round2(sumNetWpm / tests.length),
    avgAccuracy: round2(sumAcc / tests.length),
    avgConsistency: round2(sumCons / tests.length),
    racesPlayed,
    racesWon,
    keyErrors,
  };
}

export function saveLocalTestResult(input: {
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
  correctWords: number;
  errorRate: number;
  remainingLives?: number;
  keyErrors: Record<string, number>;
  wpmTimeline: TypingTestRecord['wpmTimeline'];
}): {
  record: TypingTestRecord;
  newlyUnlockedIds: string[];
  updatedProfile: UserProfile;
  xpEarned: number;
} {
  const profile = getLocalProfile() ?? createGuestProfile();
  const tests = getLocalTests();
  const pbs = getLocalPersonalBests();
  const unlockedMap = getLocalAchievementsMap();

  const pbKeyIndex = pbs.findIndex(
    (pb) => pb.mode === input.mode && pb.targetDurationSeconds === input.targetDurationSeconds
  );
  const existingPb = pbKeyIndex >= 0 ? pbs[pbKeyIndex] : undefined;
  const isPersonalBest = !existingPb || input.netWpm > existingPb.netWpm;

  const streakUpdate = computeNextStreak(
    profile.lastActiveDate,
    profile.currentStreak,
    profile.longestStreak
  );

  const xpEarned = calculateTestXp({
    netWpm: input.netWpm,
    accuracy: input.accuracy,
    durationSeconds: input.durationSeconds,
    mode: input.mode,
    isPersonalBest,
    currentStreak: streakUpdate.currentStreak,
  });

  const score = calculateModeScore(input.mode, {
    netWpm: input.netWpm,
    accuracy: input.accuracy,
    consistency: input.consistency,
    correctWords: input.correctWords,
    mistakes: input.incorrectChars,
    remainingLives: input.remainingLives,
  });

  const record: TypingTestRecord = {
    id: `local-test-${crypto.randomUUID()}`,
    userId: profile.id,
    mode: input.mode,
    difficulty: input.difficulty,
    passageId: input.passageId,
    durationSeconds: input.durationSeconds,
    targetDurationSeconds: input.targetDurationSeconds,
    grossWpm: input.grossWpm,
    netWpm: input.netWpm,
    cpm: input.cpm,
    accuracy: input.accuracy,
    consistency: input.consistency,
    correctChars: input.correctChars,
    incorrectChars: input.incorrectChars,
    totalChars: input.totalChars,
    totalWords: input.totalWords,
    errorRate: input.errorRate,
    score,
    xpEarned,
    isPersonalBest,
    isLeaderboardEligible: input.mode !== 'zen' && input.mode !== 'custom',
    keyErrors: input.keyErrors,
    wpmTimeline: input.wpmTimeline,
    createdAt: new Date().toISOString(),
  };

  const nextTests = [record, ...tests].slice(0, 500);
  writeJson(STORAGE_KEYS.tests, nextTests);

  if (isPersonalBest) {
    const newPb: PersonalBest = {
      mode: input.mode,
      targetDurationSeconds: input.targetDurationSeconds,
      testId: record.id,
      netWpm: input.netWpm,
      grossWpm: input.grossWpm,
      accuracy: input.accuracy,
      consistency: input.consistency,
      achievedAt: record.createdAt,
    };
    const nextPbs = [...pbs];
    if (pbKeyIndex >= 0) nextPbs[pbKeyIndex] = newPb;
    else nextPbs.push(newPb);
    writeJson(STORAGE_KEYS.personalBests, nextPbs);
  }

  const nextStats = computeStatsFromTests(nextTests);
  const { newlyUnlocked } = evaluateAchievements({
    stats: nextStats,
    tests: nextTests,
    longestStreak: streakUpdate.longestStreak,
    unlockedMap,
  });

  let bonusXp = 0;
  const nowIso = new Date().toISOString();
  const nextUnlocked = { ...unlockedMap };
  for (const ach of newlyUnlocked) {
    nextUnlocked[ach.id] = nowIso;
    bonusXp += ach.xpReward;
  }
  if (newlyUnlocked.length > 0) {
    writeJson(STORAGE_KEYS.achievements, nextUnlocked);
  }

  const totalXp = profile.xp + xpEarned + bonusXp;
  const levelInfo = getLevelFromXp(totalXp);
  const updatedProfile: UserProfile = {
    ...profile,
    xp: totalXp,
    level: levelInfo.level,
    currentStreak: streakUpdate.currentStreak,
    longestStreak: streakUpdate.longestStreak,
    lastActiveDate: streakUpdate.lastActiveDate,
  };
  saveLocalProfile(updatedProfile);

  return {
    record,
    newlyUnlockedIds: newlyUnlocked.map((a) => a.id),
    updatedProfile,
    xpEarned: xpEarned + bonusXp,
  };
}

export function recordLocalRaceResult(won: boolean): void {
  const played = readJson<number>(STORAGE_KEYS.racesPlayed, 0) + 1;
  writeJson(STORAGE_KEYS.racesPlayed, played);
  if (won) {
    const wins = readJson<number>(STORAGE_KEYS.racesWon, 0) + 1;
    writeJson(STORAGE_KEYS.racesWon, wins);
  }
}

export function resetAllLocalData(): void {
  if (!canUseStorage()) return;
  Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
}

export function exportLocalDataJson(): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      source: 'TypeRush Local Store',
      profile: getLocalProfile(),
      tests: getLocalTests(),
      personalBests: getLocalPersonalBests(),
      achievements: getLocalAchievementsMap(),
      preferences: getStoredPreferences(),
    },
    null,
    2
  );
}
