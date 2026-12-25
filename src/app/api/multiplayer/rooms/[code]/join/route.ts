import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseAdminClient, getSupabaseServerClient } from '@/lib/supabase/server';
import { mapRoomRow } from '@/lib/multiplayer';

export async function POST(
  _request: Request,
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
    return NextResponse.json({ error: 'Sign in required to join a room.' }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: 'Service role key missing.' }, { status: 503 });
  }

  const { data: room } = await admin
    .from('race_rooms')
    .select('*, race_participants(*)')
    .eq('code', code.toUpperCase())
    .maybeSingle();

  if (!room) {
    return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
  }
  if (room.status !== 'lobby') {
    return NextResponse.json({ error: 'This race has already started.' }, { status: 409 });
  }
  const existing = (room.race_participants ?? []).find(
    (p: { user_id: string }) => p.user_id === user.id
  );
  if (!existing && (room.race_participants ?? []).length >= room.max_players) {
    return NextResponse.json({ error: 'Room is full.' }, { status: 409 });
  }

  if (!existing) {
    const { data: profile } = await admin
      .from('profiles')
      .select('display_name, avatar_color')
      .eq('id', user.id)
      .single();

    await admin.from('race_participants').insert({
      room_id: room.id,
      user_id: user.id,
      display_name: profile?.display_name ?? 'Racer',
      avatar_color: profile?.avatar_color ?? '#8b5cf6',
      is_ready: false,
    });
  }

  const { data: updated } = await admin
    .from('race_rooms')
    .select('*, race_participants(*)')
    .eq('id', room.id)
    .single();

  return NextResponse.json({ ok: true, room: mapRoomRow(updated!) });
}
