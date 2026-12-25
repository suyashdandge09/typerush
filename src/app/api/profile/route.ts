import { NextResponse } from 'next/server';
import { DEFAULT_PREFERENCES } from '@/types';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { profileUpdateSchema } from '@/lib/validation';

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ backendMode: 'local', profile: null });
  }

  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

  if (!supabase || !user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { data: row, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error || !row) {
    return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
  }

  return NextResponse.json({
    backendMode: 'supabase',
    profile: {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      email: user.email,
      bio: row.bio,
      avatarColor: row.avatar_color,
      countryCode: row.country_code,
      xp: Number(row.xp),
      level: row.level,
      currentStreak: row.current_streak,
      longestStreak: row.longest_streak,
      lastActiveDate: row.last_active_date,
      preferences: { ...DEFAULT_PREFERENCES, ...(row.preferences ?? {}) },
      isPublic: row.is_public,
      createdAt: row.created_at,
    },
  });
}

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Cloud backend not configured.' }, { status: 503 });
  }

  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

  if (!supabase || !user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const updatePayload: Record<string, unknown> = {};
  if (parsed.data.username !== undefined) updatePayload.username = parsed.data.username;
  if (parsed.data.displayName !== undefined) updatePayload.display_name = parsed.data.displayName;
  if (parsed.data.bio !== undefined) updatePayload.bio = parsed.data.bio;
  if (parsed.data.avatarColor !== undefined) updatePayload.avatar_color = parsed.data.avatarColor;
  if (parsed.data.countryCode !== undefined) updatePayload.country_code = parsed.data.countryCode;
  if (parsed.data.isPublic !== undefined) updatePayload.is_public = parsed.data.isPublic;
  if (parsed.data.preferences !== undefined) updatePayload.preferences = parsed.data.preferences;

  const { data, error } = await supabase
    .from('profiles')
    .update(updatePayload)
    .eq('id', user.id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.code === '23505' ? 'Username is already taken.' : 'Failed to update profile.' },
      { status: error.code === '23505' ? 409 : 500 }
    );
  }

  return NextResponse.json({ ok: true, profile: data });
}
