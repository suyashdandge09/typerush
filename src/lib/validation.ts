import { z } from 'zod';

export const gameModeSchema = z.enum([
  'time-attack',
  'word-rush',
  'accuracy',
  'paragraph',
  'zen',
  'survival',
  'custom',
]);

export const difficultySchema = z.enum(['easy', 'medium', 'hard', 'code']);

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters.')
    .max(24, 'Username must be 24 characters or fewer.')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Only letters, numbers, hyphens, and underscores are allowed.'),
  displayName: z.string().min(1, 'Display name is required.').max(40, 'Max 40 characters.'),
  email: z.string().email('Please enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .regex(/[A-Z]/, 'Include at least one uppercase letter.')
    .regex(/[0-9]/, 'Include at least one number.'),
});

export const profileUpdateSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .optional(),
  displayName: z.string().min(1).max(40).optional(),
  bio: z.string().max(240).optional(),
  avatarColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  countryCode: z.string().length(2).nullable().optional(),
  isPublic: z.boolean().optional(),
  preferences: z.record(z.unknown()).optional(),
});

export const startSessionSchema = z.object({
  mode: gameModeSchema,
  durationSeconds: z.number().int().min(0).max(3600).default(60),
  difficulty: difficultySchema.default('medium'),
  includePunctuation: z.boolean().default(false),
  includeNumbers: z.boolean().default(false),
  passageId: z.string().max(240).optional(),
});

export const wpmSampleSchema = z.object({
  second: z.number().min(0).max(3600),
  grossWpm: z.number().min(0).max(400),
  netWpm: z.number().min(0).max(400),
  errors: z.number().int().min(0),
  accuracy: z.number().min(0).max(100),
});

export const submitTestSchema = z.object({
  sessionId: z.string().uuid(),
  typedText: z.string().min(1).max(20000),
  elapsedMs: z.number().int().min(1000).max(3_600_000),
  totalKeystrokes: z.number().int().min(1).max(50000),
  correctKeystrokes: z.number().int().min(0).max(50000),
  incorrectKeystrokes: z.number().int().min(0).max(50000),
  remainingLives: z.number().int().min(0).max(10).optional(),
  keyErrors: z.record(z.number().int().min(0).max(1000)).default({}),
  samples: z.array(wpmSampleSchema).max(600).default([]),
});

export const leaderboardQuerySchema = z.object({
  period: z.enum(['daily', 'weekly', 'monthly', 'all_time']).default('all_time'),
  mode: gameModeSchema.optional(),
  duration: z.coerce.number().int().min(0).max(3600).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const createRoomSchema = z.object({
  name: z.string().min(3, 'Room name must be at least 3 characters.').max(50),
  difficulty: difficultySchema.default('medium'),
  maxPlayers: z.number().int().min(2).max(12).default(6),
  isPrivate: z.boolean().default(false),
});

export const roomProgressSchema = z.object({
  charsTyped: z.number().int().min(0).max(10000),
  netWpm: z.number().min(0).max(300),
  accuracy: z.number().min(0).max(100),
});

export const roomFinishSchema = z.object({
  typedText: z.string().min(1).max(10000),
  elapsedMs: z.number().int().min(1000).max(600_000),
  correctKeystrokes: z.number().int().min(0).max(50000),
  totalKeystrokes: z.number().int().min(1).max(50000),
});
