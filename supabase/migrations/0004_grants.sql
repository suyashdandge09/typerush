-- ============================================================================
-- TypeRush Migration 0004: Explicit Least-Privilege Role Grants
-- Required on newer Supabase projects where default public schema table grants
-- are not automatically applied to anon, authenticated, and service_role.
-- RLS policies from 0001_initial_schema.sql continue to enforce row access.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Trusted backend (service_role) needs full DML access for server-side writes
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Public (anon) read-only access (filtered strictly by RLS policies)
grant select on table
  public.profiles,
  public.user_stats,
  public.typing_tests,
  public.personal_bests,
  public.achievements,
  public.user_achievements,
  public.daily_challenges,
  public.race_rooms,
  public.race_participants,
  public.race_results
to anon;

-- Signed-in (authenticated) read-only access (filtered strictly by RLS policies)
grant select on table
  public.profiles,
  public.user_stats,
  public.typing_sessions,
  public.typing_tests,
  public.personal_bests,
  public.achievements,
  public.user_achievements,
  public.daily_challenges,
  public.user_daily_challenges,
  public.race_rooms,
  public.race_participants,
  public.race_results
to authenticated;

-- Allow signed-in users to update ONLY safe profile fields (NOT xp/level/streaks)
revoke update on public.profiles from authenticated;
grant update (username, display_name, bio, avatar_color, country_code, preferences, is_public)
  on public.profiles to authenticated;

-- Re-confirm RPC execute permissions
grant execute on function public.can_view_race_room(uuid, uuid) to anon, authenticated, service_role;
grant execute on function public.get_leaderboard(text, text, integer, integer) to anon, authenticated, service_role;
