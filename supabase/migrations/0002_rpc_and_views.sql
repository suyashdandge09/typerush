-- ============================================================================
-- TypeRush Migration 0002: Leaderboard RPC & Integrity Helpers
-- Uses explicit UTC timestamptz truncation (date_trunc(..., now(), 'UTC')).
-- ============================================================================

create or replace function public.get_leaderboard(
  p_period text default 'all_time',
  p_mode text default null,
  p_duration integer default null,
  p_limit integer default 50
)
returns table (
  rank bigint,
  user_id uuid,
  username text,
  display_name text,
  avatar_color text,
  level integer,
  net_wpm numeric,
  gross_wpm numeric,
  accuracy numeric,
  consistency numeric,
  mode text,
  duration_seconds numeric,
  target_duration_seconds integer,
  achieved_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with filtered as (
    select
      t.user_id,
      t.net_wpm,
      t.gross_wpm,
      t.accuracy,
      t.consistency,
      t.mode,
      t.duration_seconds,
      t.target_duration_seconds,
      t.created_at,
      row_number() over (
        partition by t.user_id
        order by t.net_wpm desc, t.accuracy desc, t.created_at asc
      ) as rn
    from public.typing_tests t
    join public.profiles p on p.id = t.user_id
    where t.is_leaderboard_eligible = true
      and p.is_public = true
      and (p_mode is null or t.mode = p_mode)
      and (p_duration is null or t.target_duration_seconds = p_duration)
      and (
        case p_period
          when 'daily' then t.created_at >= date_trunc('day', now(), 'UTC')
          when 'weekly' then t.created_at >= date_trunc('week', now(), 'UTC')
          when 'monthly' then t.created_at >= date_trunc('month', now(), 'UTC')
          else true
        end
      )
  )
  select
    row_number() over (order by f.net_wpm desc, f.accuracy desc, f.created_at asc) as rank,
    f.user_id,
    p.username,
    p.display_name,
    p.avatar_color,
    p.level,
    f.net_wpm,
    f.gross_wpm,
    f.accuracy,
    f.consistency,
    f.mode,
    f.duration_seconds,
    f.target_duration_seconds,
    f.created_at as achieved_at
  from filtered f
  join public.profiles p on p.id = f.user_id
  where f.rn = 1
  order by f.net_wpm desc, f.accuracy desc, f.created_at asc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;

grant execute on function public.get_leaderboard(text, text, integer, integer) to anon, authenticated;
