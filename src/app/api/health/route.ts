import { NextResponse } from 'next/server';
import { getBackendMode, isServiceRoleConfigured, isSupabaseConfigured } from '@/lib/supabase/config';

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'typerush-api',
    backendMode: getBackendMode(),
    supabaseConfigured: isSupabaseConfigured(),
    serviceRoleConfigured: isServiceRoleConfigured(),
    timestamp: new Date().toISOString(),
  });
}
