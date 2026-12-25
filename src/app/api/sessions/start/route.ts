import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getPassageForMode } from '@/lib/passages';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getSupabaseAdminClient, getSupabaseServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { startSessionSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`session-start:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many session requests. Please slow down.' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((limit.resetAt - Date.now()) / 1000)) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = startSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { mode, durationSeconds, difficulty, includePunctuation, includeNumbers, passageId } = parsed.data;
  const seed = `${mode}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const passage = getPassageForMode({
    mode,
    difficulty,
    durationSeconds: durationSeconds || 60,
    includePunctuation,
    includeNumbers,
    seed,
    passageId,
  });

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      backendMode: 'local',
      sessionId: crypto.randomUUID(),
      passageId: passage.id,
      passageText: passage.text,
      passageTitle: passage.title,
      mode,
      difficulty,
      durationSeconds,
      nonce: crypto.randomBytes(8).toString('hex'),
      startedAt: new Date().toISOString(),
    });
  }

  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

  if (!user) {
    return NextResponse.json(
      {
        backendMode: 'supabase',
        authenticated: false,
        sessionId: crypto.randomUUID(),
        passageId: passage.id,
        passageText: passage.text,
        passageTitle: passage.title,
        mode,
        difficulty,
        durationSeconds,
        startedAt: new Date().toISOString(),
      },
      { status: 200 }
    );
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: 'Server service role key is not configured.' },
      { status: 503 }
    );
  }

  const nonce = crypto.randomBytes(16).toString('hex');
  const passageHash = crypto.createHash('sha256').update(passage.text).digest('hex');

  const { data: sessionRow, error } = await admin
    .from('typing_sessions')
    .insert({
      user_id: user.id,
      mode,
      duration_seconds: durationSeconds,
      difficulty,
      passage_id: passage.id,
      passage_hash: passageHash,
      include_punctuation: includePunctuation,
      include_numbers: includeNumbers,
      nonce,
    })
    .select('id, created_at, expires_at')
    .single();

  if (error || !sessionRow) {
    return NextResponse.json(
      { error: 'Failed to create typing session.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    backendMode: 'supabase',
    authenticated: true,
    sessionId: sessionRow.id,
    passageId: passage.id,
    passageText: passage.text,
    passageTitle: passage.title,
    mode,
    difficulty,
    durationSeconds,
    nonce,
    startedAt: sessionRow.created_at,
    expiresAt: sessionRow.expires_at,
  });
}
