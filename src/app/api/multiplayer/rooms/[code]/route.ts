import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { mapRoomRow } from '@/lib/multiplayer';

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Cloud multiplayer not configured.' }, { status: 503 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: 'Service unavailable.' }, { status: 503 });
  }

  const { data: room, error } = await admin
    .from('race_rooms')
    .select('*, race_participants(*)')
    .eq('code', code.toUpperCase())
    .maybeSingle();

  if (error || !room) {
    return NextResponse.json({ error: 'Race room not found.' }, { status: 404 });
  }

  return NextResponse.json({ room: mapRoomRow(room) });
}
