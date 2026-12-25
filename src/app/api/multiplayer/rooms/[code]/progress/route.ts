import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseAdminClient, getSupabaseServerClient } from '@/lib/supabase/server';
import { roomProgressSchema } from '@/lib/validation';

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

  const parsed = roomProgressSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid progress update.' }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: 'Service unavailable.' }, { status: 503 });
  }

  const { data: room } = await admin
    .from('race_rooms')
    .select('id, status, passage_text')
    .eq('code', code.toUpperCase())
    .maybeSingle();

  if (!room) {
    return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
  }

  const totalLen = Math.max(1, room.passage_text.length);
  const clampedChars = Math.min(parsed.data.charsTyped, totalLen);
  const progress = Math.min(100, Math.round((clampedChars / totalLen) * 1000) / 10);

  if (room.status === 'countdown') {
    await admin.from('race_rooms').update({ status: 'racing' }).eq('id', room.id);
  }

  await admin
    .from('race_participants')
    .update({
      chars_typed: clampedChars,
      progress,
      net_wpm: parsed.data.netWpm,
      accuracy: parsed.data.accuracy,
    })
    .eq('room_id', room.id)
    .eq('user_id', user.id);

  return NextResponse.json({ ok: true, progress });
}
