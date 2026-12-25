import { NextResponse } from 'next/server';
import { ACHIEVEMENTS } from '@/lib/gamification';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      backendMode: 'local',
      achievements: ACHIEVEMENTS,
      unlocked: {},
    });
  }

  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

  const unlocked: Record<string, string> = {};
  if (supabase && user) {
    const { data: rows } = await supabase
      .from('user_achievements')
      .select('achievement_id, unlocked_at')
      .eq('user_id', user.id);
    for (const r of rows ?? []) {
      unlocked[r.achievement_id] = r.unlocked_at;
    }
  }

  return NextResponse.json({
    backendMode: 'supabase',
    achievements: ACHIEVEMENTS,
    unlocked,
  });
}
