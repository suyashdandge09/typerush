import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseAdminClient, getSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Cloud multiplayer not configured.' }, { status: 503 });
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
    return NextResponse.json({ error: 'Service unavailable.' }, { status: 503 });
  }

  const body = (await request.json().catch(() => ({}))) as { isReady?: boolean };
  const isReady = Boolean(body.isReady);

  const { data: room } = await admin
    .from('race_rooms')
    .select('id, status')
    .eq('code', code.toUpperCase())
    .maybeSingle();

  if (!room) {
    return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
  }

  await admin
    .from('race_participants')
    .update({ is_ready: isReady })
    .eq('room_id', room.id)
    .eq('user_id', user.id);

  // Auto-trigger countdown when at least 2 participants and all are ready
  const { data: participants } = await admin
    .from('race_participants')
    .select('is_ready')
    .eq('room_id', room.id);

  const allReady =
    (participants?.length ?? 0) >= 2 &&
    (participants ?? []).every((p) => p.is_ready);

  if (allReady && room.status === 'lobby') {
    const countdownStart = new Date().toISOString();
    const raceStart = new Date(Date.now() + 4000).toISOString();
    await admin
      .from('race_rooms')
      .update({
        status: 'countdown',
        countdown_starts_at: countdownStart,
        started_at: raceStart,
      })
      .eq('id', room.id);
  }

  return NextResponse.json({ ok: true, allReady });
}
