import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ backendMode: 'local', stats: null, personalBests: [] });
  }

  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

  if (!supabase || !user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const [{ data: statsRow }, { data: pbRows }] = await Promise.all([
    supabase.from('user_stats').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('personal_bests').select('*').eq('user_id', user.id).order('net_wpm', { ascending: false }),
  ]);

  return NextResponse.json({
    backendMode: 'supabase',
    stats: statsRow
      ? {
          totalTests: statsRow.total_tests,
          totalTimeSeconds: statsRow.total_time_seconds,
          totalWords: statsRow.total_words,
          totalCharacters: Number(statsRow.total_characters),
          bestNetWpm: Number(statsRow.best_net_wpm),
          bestGrossWpm: Number(statsRow.best_gross_wpm),
          bestAccuracy: Number(statsRow.best_accuracy),
          avgNetWpm: Number(statsRow.avg_net_wpm),
          avgAccuracy: Number(statsRow.avg_accuracy),
          avgConsistency: Number(statsRow.avg_consistency),
          racesPlayed: statsRow.races_played,
          racesWon: statsRow.races_won,
          keyErrors: statsRow.key_errors ?? {},
        }
      : null,
    personalBests: (pbRows ?? []).map((pb) => ({
      mode: pb.mode,
      targetDurationSeconds: pb.target_duration_seconds,
      testId: pb.test_id,
      netWpm: Number(pb.net_wpm),
      grossWpm: Number(pb.gross_wpm),
      accuracy: Number(pb.accuracy),
      consistency: Number(pb.consistency),
      achievedAt: pb.achieved_at,
    })),
  });
}
