import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { leaderboardQuerySchema } from '@/lib/validation';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = leaderboardQuerySchema.safeParse({
    period: searchParams.get('period') ?? 'all_time',
    mode: searchParams.get('mode') || undefined,
    duration: searchParams.get('duration') || undefined,
    limit: searchParams.get('limit') ?? 50,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      backendMode: 'local',
      period: parsed.data.period,
      entries: [],
      message:
        'Global leaderboard requires Supabase credentials. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to load shared global rankings.',
    });
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database client unavailable.' }, { status: 503 });
  }

  const { period, mode, duration, limit } = parsed.data;
  const { data, error } = await supabase.rpc('get_leaderboard', {
    p_period: period,
    p_mode: mode ?? null,
    p_duration: duration ?? null,
    p_limit: limit,
  });

  if (error) {
    return NextResponse.json(
      { error: 'Failed to load leaderboard rankings.' },
      { status: 500 }
    );
  }

  const entries = (data ?? []).map((row: Record<string, unknown>) => ({
    rank: Number(row.rank),
    userId: String(row.user_id),
    username: String(row.username),
    displayName: String(row.display_name),
    avatarColor: String(row.avatar_color ?? '#8b5cf6'),
    level: Number(row.level ?? 1),
    netWpm: Number(row.net_wpm),
    grossWpm: Number(row.gross_wpm),
    accuracy: Number(row.accuracy),
    consistency: Number(row.consistency),
    mode: String(row.mode),
    durationSeconds: Number(row.duration_seconds),
    targetDurationSeconds: Number(row.target_duration_seconds),
    achievedAt: String(row.achieved_at),
  }));

  return NextResponse.json({
    backendMode: 'supabase',
    period,
    entries,
  });
}
