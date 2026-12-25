import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ backendMode: 'local', tests: [], total: 0 });
  }

  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

  if (!supabase || !user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('mode');
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 30));
  const offset = Math.max(0, Number(searchParams.get('offset')) || 0);

  let query = supabase
    .from('typing_tests')
    .select('*', { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (mode && mode !== 'all') {
    query = query.eq('mode', mode);
  }

  const { data, count, error } = await query;
  if (error) {
    return NextResponse.json({ error: 'Failed to load typing history.' }, { status: 500 });
  }

  const tests = (data ?? []).map((row) => ({
    id: row.id,
    sessionId: row.session_id,
    userId: row.user_id,
    mode: row.mode,
    difficulty: row.difficulty,
    passageId: row.passage_id,
    durationSeconds: Number(row.duration_seconds),
    targetDurationSeconds: row.target_duration_seconds,
    grossWpm: Number(row.gross_wpm),
    netWpm: Number(row.net_wpm),
    cpm: Number(row.cpm),
    accuracy: Number(row.accuracy),
    consistency: Number(row.consistency),
    correctChars: row.correct_chars,
    incorrectChars: row.incorrect_chars,
    totalChars: row.total_chars,
    totalWords: row.total_words,
    errorRate: Number(row.error_rate),
    score: row.score,
    xpEarned: row.xp_earned,
    isPersonalBest: row.is_personal_best,
    isLeaderboardEligible: row.is_leaderboard_eligible,
    keyErrors: row.key_errors ?? {},
    wpmTimeline: row.wpm_timeline ?? [],
    createdAt: row.created_at,
  }));

  return NextResponse.json({
    backendMode: 'supabase',
    tests,
    total: count ?? tests.length,
  });
}
