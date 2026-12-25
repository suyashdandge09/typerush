import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseAdminClient, getSupabaseServerClient } from '@/lib/supabase/server';
import { calculateAccuracy, calculateNetWpm, evaluateTypedText, round2 } from '@/lib/typing-engine';
import { roomFinishSchema } from '@/lib/validation';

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

  const parsed = roomFinishSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid race submission.' }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: 'Service unavailable.' }, { status: 503 });
  }

  const { data: room } = await admin
    .from('race_rooms')
    .select('*')
    .eq('code', code.toUpperCase())
    .maybeSingle();

  if (!room) {
    return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
  }

  const evaluated = evaluateTypedText(room.passage_text, parsed.data.typedText);
  const netWpm = calculateNetWpm(
    parsed.data.typedText.length,
    evaluated.uncorrectedErrors,
    parsed.data.elapsedMs
  );
  const accuracy = calculateAccuracy(
    parsed.data.correctKeystrokes,
    parsed.data.totalKeystrokes
  );

  if (netWpm > 300) {
    return NextResponse.json({ error: 'Submitted speed failed integrity checks.' }, { status: 422 });
  }

  const { count: finishedCount } = await admin
    .from('race_results')
    .select('id', { count: 'exact', head: true })
    .eq('room_id', room.id);

  const placement = (finishedCount ?? 0) + 1;
  const xpEarned = placement === 1 ? 150 : placement === 2 ? 95 : placement === 3 ? 65 : 40;
  const nowIso = new Date().toISOString();

  await admin.from('race_results').upsert({
    room_id: room.id,
    user_id: user.id,
    placement,
    net_wpm: netWpm,
    accuracy,
    elapsed_seconds: round2(parsed.data.elapsedMs / 1000),
    xp_earned: xpEarned,
  });

  await admin
    .from('race_participants')
    .update({
      progress: 100,
      chars_typed: room.passage_text.length,
      net_wpm: netWpm,
      accuracy,
      finished_at: nowIso,
      placement,
    })
    .eq('room_id', room.id)
    .eq('user_id', user.id);

  // Increment race counters
  const { data: statsRow } = await admin
    .from('user_stats')
    .select('races_played, races_won')
    .eq('user_id', user.id)
    .maybeSingle();

  await admin.from('user_stats').upsert({
    user_id: user.id,
    races_played: (statsRow?.races_played ?? 0) + 1,
    races_won: (statsRow?.races_won ?? 0) + (placement === 1 ? 1 : 0),
  });

  // Mark room finished when all participants finish
  const { data: remaining } = await admin
    .from('race_participants')
    .select('user_id')
    .eq('room_id', room.id)
    .is('finished_at', null);

  if ((remaining?.length ?? 0) === 0) {
    await admin
      .from('race_rooms')
      .update({ status: 'finished', finished_at: nowIso })
      .eq('id', room.id);
  }

  return NextResponse.json({
    ok: true,
    placement,
    netWpm,
    accuracy,
    xpEarned,
  });
}
