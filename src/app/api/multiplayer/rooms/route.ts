import { NextResponse } from 'next/server';
import { mapRoomRow } from '@/lib/multiplayer';
import { getPassageForMode } from '@/lib/passages';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseAdminClient, getSupabaseServerClient } from '@/lib/supabase/server';
import { generateRoomCode } from '@/lib/utils';
import { createRoomSchema } from '@/lib/validation';

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      backendMode: 'local',
      rooms: [],
      message: 'Cloud multiplayer requires Supabase credentials. Use Local Arena Simulation below.',
    });
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const { data: rooms, error } = await supabase
    .from('race_rooms')
    .select('*, race_participants(*)')
    .eq('is_private', false)
    .in('status', ['lobby', 'countdown'])
    .order('created_at', { ascending: false })
    .limit(25);

  if (error) {
    return NextResponse.json({ error: 'Failed to load rooms.' }, { status: 500 });
  }

  return NextResponse.json({
    backendMode: 'supabase',
    rooms: (rooms ?? []).map(mapRoomRow),
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`room-create:${ip}`, 12, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many room creation requests.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = createRoomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Cloud multiplayer is unavailable in local mode.' },
      { status: 503 }
    );
  }

  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

  if (!user) {
    return NextResponse.json({ error: 'Sign in required to create a multiplayer room.' }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: 'Service role key missing.' }, { status: 503 });
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('display_name, avatar_color')
    .eq('id', user.id)
    .single();

  const passage = getPassageForMode({
    mode: 'paragraph',
    difficulty: parsed.data.difficulty,
    seed: `race-${Date.now()}-${Math.random()}`,
  });

  const code = generateRoomCode();

  const { data: room, error } = await admin
    .from('race_rooms')
    .insert({
      code,
      host_id: user.id,
      name: parsed.data.name,
      passage_id: passage.id,
      passage_text: passage.text,
      difficulty: parsed.data.difficulty,
      max_players: parsed.data.maxPlayers,
      is_private: parsed.data.isPrivate,
      status: 'lobby',
    })
    .select('*')
    .single();

  if (error || !room) {
    return NextResponse.json({ error: 'Failed to create race room.' }, { status: 500 });
  }

  const { data: participant } = await admin
    .from('race_participants')
    .insert({
      room_id: room.id,
      user_id: user.id,
      display_name: profile?.display_name ?? 'Racer',
      avatar_color: profile?.avatar_color ?? '#8b5cf6',
      is_ready: false,
    })
    .select('*')
    .single();

  return NextResponse.json({
    ok: true,
    room: mapRoomRow({ ...room, race_participants: participant ? [participant] : [] }),
  });
}
