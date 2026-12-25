import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { calculateModeScore } from '@/lib/game-modes';
import {
  calculateTestXp,
  computeNextStreak,
  evaluateAchievements,
  getLevelFromXp,
} from '@/lib/gamification';
import { getPassageById } from '@/lib/passages';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseAdminClient, getSupabaseServerClient } from '@/lib/supabase/server';
import {
  computeMetrics,
  round2,
  validatePlausibleMetrics,
} from '@/lib/typing-engine';
import { submitTestSchema } from '@/lib/validation';
import type { GameModeId, TypingTestRecord, UserStats } from '@/types';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`test-submit:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait before submitting another run.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = submitTestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Cloud backend is not configured. Save runs via local mode in the browser.' },
      { status: 503 }
    );
  }

  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY is required on the server to verify scores.' },
      { status: 503 }
    );
  }

  const {
    sessionId,
    typedText,
    elapsedMs,
    totalKeystrokes,
    correctKeystrokes,
    incorrectKeystrokes,
    remainingLives,
    keyErrors,
    samples,
  } = parsed.data;

  // 1. Fetch & verify session ownership, expiry, and single-use consumption
  const { data: session, error: sessionError } = await admin
    .from('typing_sessions')
    .select('*')
    .eq('id', sessionId)
    .single();

  if (sessionError || !session) {
    return NextResponse.json({ error: 'Typing session not found.' }, { status: 404 });
  }
  if (session.user_id !== user.id) {
    return NextResponse.json({ error: 'Session does not belong to the signed-in user.' }, { status: 403 });
  }
  if (session.consumed_at) {
    return NextResponse.json({ error: 'This typing session has already been submitted.' }, { status: 409 });
  }
  if (new Date(session.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: 'Typing session expired. Please start a new test.' }, { status: 410 });
  }

  // 2. Reconstruct canonical passage server-side and verify SHA-256 hash
  const passage = getPassageById(session.passage_id);
  if (!passage) {
    return NextResponse.json({ error: 'Could not verify passage integrity.' }, { status: 400 });
  }
  const expectedHash = crypto.createHash('sha256').update(passage.text).digest('hex');
  if (expectedHash !== session.passage_hash) {
    return NextResponse.json({ error: 'Passage hash mismatch detected.' }, { status: 400 });
  }

  // 3. Recompute ALL metrics server-side (never trust client-reported WPM/accuracy)
  const serverWallElapsedMs = Date.now() - new Date(session.created_at).getTime();
  // Ensure client elapsed time cannot be artificially compressed below server wall time by more than small network jitter
  if (elapsedMs > serverWallElapsedMs + 10_000) {
    return NextResponse.json({ error: 'Submitted elapsed time exceeds server session age.' }, { status: 400 });
  }

  const safeTargetText = passage.text.slice(0, Math.max(typedText.length, passage.text.length));
  const metrics = computeMetrics({
    targetText: safeTargetText,
    typedText: typedText.slice(0, passage.text.length),
    elapsedMs,
    totalKeystrokes: Math.max(totalKeystrokes, typedText.length),
    correctKeystrokes: Math.min(correctKeystrokes, totalKeystrokes),
    incorrectKeystrokes: Math.min(incorrectKeystrokes, totalKeystrokes),
    samples,
  });

  const plausibility = validatePlausibleMetrics({
    grossWpm: metrics.grossWpm,
    netWpm: metrics.netWpm,
    elapsedMs,
    typedLength: typedText.length,
    targetDurationSeconds:
      session.mode === 'paragraph' || session.mode === 'zen' || session.mode === 'survival' || session.mode === 'custom'
        ? 0
        : session.duration_seconds,
  });

  if (!plausibility.valid) {
    return NextResponse.json(
      { error: plausibility.reason ?? 'Submission failed integrity validation.' },
      { status: 422 }
    );
  }

  // 4. Mark session consumed atomically
  const { data: consumed, error: consumeErr } = await admin
    .from('typing_sessions')
    .update({ consumed_at: new Date().toISOString() })
    .eq('id', sessionId)
    .is('consumed_at', null)
    .select('id')
    .single();

  if (consumeErr || !consumed) {
    return NextResponse.json({ error: 'Duplicate submission blocked.' }, { status: 409 });
  }

  // 5. Fetch current profile, stats, PB, and unlocked achievements
  const [{ data: profile }, { data: statsRow }, { data: existingPb }, { data: unlockedRows }, { data: recentTests }] =
    await Promise.all([
      admin.from('profiles').select('*').eq('id', user.id).single(),
      admin.from('user_stats').select('*').eq('user_id', user.id).single(),
      admin
        .from('personal_bests')
        .select('*')
        .eq('user_id', user.id)
        .eq('mode', session.mode)
        .eq('target_duration_seconds', session.duration_seconds)
        .maybeSingle(),
      admin.from('user_achievements').select('achievement_id, unlocked_at').eq('user_id', user.id),
      admin.from('typing_tests').select('mode, accuracy, consistency').eq('user_id', user.id).limit(200),
    ]);

  const mode = session.mode as GameModeId;
  const isPersonalBest = !existingPb || metrics.netWpm > Number(existingPb.net_wpm);
  const streakUpdate = computeNextStreak(
    profile?.last_active_date ?? null,
    profile?.current_streak ?? 0,
    profile?.longest_streak ?? 0
  );

  const durationSeconds = round2(elapsedMs / 1000);
  const baseXp = calculateTestXp({
    netWpm: metrics.netWpm,
    accuracy: metrics.accuracy,
    durationSeconds,
    mode,
    isPersonalBest,
    currentStreak: streakUpdate.currentStreak,
  });

  const score = calculateModeScore(mode, {
    netWpm: metrics.netWpm,
    accuracy: metrics.accuracy,
    consistency: metrics.consistency,
    correctWords: metrics.correctWords,
    mistakes: metrics.incorrectChars,
    remainingLives,
  });

  const isLeaderboardEligible = mode !== 'zen' && mode !== 'custom';

  const { data: insertedTest, error: insertError } = await admin
    .from('typing_tests')
    .insert({
      session_id: sessionId,
      user_id: user.id,
      mode,
      difficulty: session.difficulty,
      passage_id: session.passage_id,
      duration_seconds: durationSeconds,
      target_duration_seconds: session.duration_seconds,
      gross_wpm: metrics.grossWpm,
      net_wpm: metrics.netWpm,
      cpm: metrics.cpm,
      accuracy: metrics.accuracy,
      consistency: metrics.consistency,
      correct_chars: metrics.correctChars,
      incorrect_chars: metrics.incorrectChars,
      total_chars: metrics.totalCharsTyped,
      total_words: metrics.totalWords,
      error_rate: metrics.errorRate,
      score,
      xp_earned: baseXp,
      is_personal_best: isPersonalBest,
      is_leaderboard_eligible: isLeaderboardEligible,
      key_errors: keyErrors,
      wpm_timeline: samples,
    })
    .select('*')
    .single();

  if (insertError || !insertedTest) {
    return NextResponse.json({ error: 'Failed to store typing test result.' }, { status: 500 });
  }

  // 6. Update personal best
  if (isPersonalBest) {
    await admin.from('personal_bests').upsert({
      user_id: user.id,
      mode,
      target_duration_seconds: session.duration_seconds,
      test_id: insertedTest.id,
      net_wpm: metrics.netWpm,
      gross_wpm: metrics.grossWpm,
      accuracy: metrics.accuracy,
      consistency: metrics.consistency,
      achieved_at: insertedTest.created_at,
    });
  }

  // 7. Re-aggregate user_stats
  const prevTotalTests = statsRow?.total_tests ?? 0;
  const newTotalTests = prevTotalTests + 1;
  const mergedKeyErrors: Record<string, number> = { ...(statsRow?.key_errors ?? {}) };
  for (const [k, v] of Object.entries(keyErrors)) {
    mergedKeyErrors[k] = (mergedKeyErrors[k] ?? 0) + v;
  }

  const nextStats: UserStats = {
    totalTests: newTotalTests,
    totalTimeSeconds: Math.round((statsRow?.total_time_seconds ?? 0) + durationSeconds),
    totalWords: (statsRow?.total_words ?? 0) + metrics.totalWords,
    totalCharacters: Number(statsRow?.total_characters ?? 0) + metrics.totalCharsTyped,
    bestNetWpm: Math.max(Number(statsRow?.best_net_wpm ?? 0), metrics.netWpm),
    bestGrossWpm: Math.max(Number(statsRow?.best_gross_wpm ?? 0), metrics.grossWpm),
    bestAccuracy: Math.max(Number(statsRow?.best_accuracy ?? 0), metrics.accuracy),
    avgNetWpm: round2(
      (Number(statsRow?.avg_net_wpm ?? 0) * prevTotalTests + metrics.netWpm) / newTotalTests
    ),
    avgAccuracy: round2(
      (Number(statsRow?.avg_accuracy ?? 0) * prevTotalTests + metrics.accuracy) / newTotalTests
    ),
    avgConsistency: round2(
      (Number(statsRow?.avg_consistency ?? 0) * prevTotalTests + metrics.consistency) / newTotalTests
    ),
    racesPlayed: statsRow?.races_played ?? 0,
    racesWon: statsRow?.races_won ?? 0,
    keyErrors: mergedKeyErrors,
  };

  await admin.from('user_stats').upsert({
    user_id: user.id,
    total_tests: nextStats.totalTests,
    total_time_seconds: nextStats.totalTimeSeconds,
    total_words: nextStats.totalWords,
    total_characters: nextStats.totalCharacters,
    best_net_wpm: nextStats.bestNetWpm,
    best_gross_wpm: nextStats.bestGrossWpm,
    best_accuracy: nextStats.bestAccuracy,
    avg_net_wpm: nextStats.avgNetWpm,
    avg_accuracy: nextStats.avgAccuracy,
    avg_consistency: nextStats.avgConsistency,
    key_errors: nextStats.keyErrors,
  });

  // 8. Evaluate achievements server-side
  const unlockedMap: Record<string, string> = {};
  for (const row of unlockedRows ?? []) {
    unlockedMap[row.achievement_id] = row.unlocked_at;
  }
  const pseudoTests: TypingTestRecord[] = [
    ...(recentTests ?? []).map((t) => ({
      id: '',
      userId: user.id,
      mode: t.mode as GameModeId,
      difficulty: 'medium' as const,
      passageId: '',
      durationSeconds: 0,
      targetDurationSeconds: 0,
      grossWpm: 0,
      netWpm: 0,
      cpm: 0,
      accuracy: Number(t.accuracy),
      consistency: Number(t.consistency),
      correctChars: 0,
      incorrectChars: 0,
      totalChars: 0,
      totalWords: 0,
      errorRate: 0,
      score: 0,
      xpEarned: 0,
      isPersonalBest: false,
      isLeaderboardEligible: false,
      keyErrors: {},
      wpmTimeline: [],
      createdAt: '',
    })),
    {
      id: insertedTest.id,
      userId: user.id,
      mode,
      difficulty: session.difficulty,
      passageId: session.passage_id,
      durationSeconds,
      targetDurationSeconds: session.duration_seconds,
      grossWpm: metrics.grossWpm,
      netWpm: metrics.netWpm,
      cpm: metrics.cpm,
      accuracy: metrics.accuracy,
      consistency: metrics.consistency,
      correctChars: metrics.correctChars,
      incorrectChars: metrics.incorrectChars,
      totalChars: metrics.totalCharsTyped,
      totalWords: metrics.totalWords,
      errorRate: metrics.errorRate,
      score,
      xpEarned: baseXp,
      isPersonalBest,
      isLeaderboardEligible,
      keyErrors,
      wpmTimeline: samples,
      createdAt: insertedTest.created_at,
    },
  ];

  const { newlyUnlocked } = evaluateAchievements({
    stats: nextStats,
    tests: pseudoTests,
    longestStreak: streakUpdate.longestStreak,
    unlockedMap,
  });

  let bonusXp = 0;
  if (newlyUnlocked.length > 0) {
    bonusXp = newlyUnlocked.reduce((sum, a) => sum + a.xpReward, 0);
    await admin.from('user_achievements').insert(
      newlyUnlocked.map((a) => ({
        user_id: user.id,
        achievement_id: a.id,
        test_id: insertedTest.id,
      }))
    );
  }

  const totalXp = Number(profile?.xp ?? 0) + baseXp + bonusXp;
  const levelInfo = getLevelFromXp(totalXp);

  await admin
    .from('profiles')
    .update({
      xp: totalXp,
      level: levelInfo.level,
      current_streak: streakUpdate.currentStreak,
      longest_streak: streakUpdate.longestStreak,
      last_active_date: streakUpdate.lastActiveDate,
    })
    .eq('id', user.id);

  return NextResponse.json({
    ok: true,
    test: {
      ...insertedTest,
      xpEarned: baseXp + bonusXp,
      isPersonalBest,
    },
    metrics,
    score,
    xpEarned: baseXp + bonusXp,
    level: levelInfo.level,
    streak: streakUpdate.currentStreak,
    newlyUnlockedIds: newlyUnlocked.map((a) => a.id),
  });
}
