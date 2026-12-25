-- ============================================================================
-- TypeRush Migration 0001: Initial Schema, Indexes, Triggers & RLS Policies
-- Verified for PostgreSQL 15+ (Supabase), idempotent re-run safety, and
-- recursion-free Row Level Security.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper: updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 24 and username ~ '^[a-zA-Z0-9_-]+$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  bio text not null default '' check (char_length(bio) <= 240),
  avatar_color text not null default '#8b5cf6' check (avatar_color ~ '^#[0-9a-fA-F]{6}$'),
  country_code text check (country_code is null or char_length(country_code) = 2),
  xp bigint not null default 0 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_active_date date,
  preferences jsonb not null default '{}'::jsonb,
  is_public boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. USER STATS (Aggregated server-side)
-- ----------------------------------------------------------------------------
create table if not exists public.user_stats (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  total_tests integer not null default 0 check (total_tests >= 0),
  total_time_seconds integer not null default 0 check (total_time_seconds >= 0),
  total_words integer not null default 0 check (total_words >= 0),
  total_characters bigint not null default 0 check (total_characters >= 0),
  best_net_wpm numeric(6,2) not null default 0,
  best_gross_wpm numeric(6,2) not null default 0,
  best_accuracy numeric(5,2) not null default 0,
  avg_net_wpm numeric(6,2) not null default 0,
  avg_accuracy numeric(5,2) not null default 0,
  avg_consistency numeric(5,2) not null default 0,
  races_played integer not null default 0 check (races_played >= 0),
  races_won integer not null default 0 check (races_won >= 0),
  key_errors jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_user_stats_updated_at on public.user_stats;
create trigger trg_user_stats_updated_at
  before update on public.user_stats
  for each row execute function public.set_updated_at();

-- Auto-create profile & user_stats row when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_username text;
  final_username text;
  final_display text;
begin
  raw_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    split_part(coalesce(new.email, 'racer'), '@', 1)
  );
  raw_username := regexp_replace(raw_username, '[^a-zA-Z0-9_-]', '', 'g');
  if char_length(raw_username) < 3 then
    raw_username := 'racer_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  final_username := substr(raw_username, 1, 18) || '_' || substr(replace(new.id::text, '-', ''), 1, 5);
  final_display := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    raw_username
  );

  insert into public.profiles (id, username, display_name)
  values (new.id, final_username, substr(final_display, 1, 40))
  on conflict (id) do nothing;

  insert into public.user_stats (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. TYPING SESSIONS (Server-issued tokens for anti-cheat verification)
-- ----------------------------------------------------------------------------
create table if not exists public.typing_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  mode text not null check (mode in ('time-attack','word-rush','accuracy','paragraph','zen','survival','custom')),
  duration_seconds integer not null default 60 check (duration_seconds between 0 and 3600),
  difficulty text not null default 'medium' check (difficulty in ('easy','medium','hard','code')),
  passage_id text not null,
  passage_hash text not null,
  include_punctuation boolean not null default false,
  include_numbers boolean not null default false,
  nonce text not null,
  consumed_at timestamptz,
  expires_at timestamptz not null default (timezone('utc', now()) + interval '30 minutes'),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_typing_sessions_user on public.typing_sessions (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 4. TYPING TESTS (Verified completed tests)
-- ----------------------------------------------------------------------------
create table if not exists public.typing_tests (
  id uuid primary key default gen_random_uuid(),
  session_id uuid unique references public.typing_sessions (id) on delete set null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  mode text not null check (mode in ('time-attack','word-rush','accuracy','paragraph','zen','survival','custom')),
  difficulty text not null default 'medium' check (difficulty in ('easy','medium','hard','code')),
  passage_id text not null,
  duration_seconds numeric(8,2) not null check (duration_seconds >= 1),
  target_duration_seconds integer not null default 0 check (target_duration_seconds >= 0),
  gross_wpm numeric(6,2) not null check (gross_wpm >= 0 and gross_wpm <= 320),
  net_wpm numeric(6,2) not null check (net_wpm >= 0 and net_wpm <= 300),
  cpm numeric(7,2) not null check (cpm >= 0),
  accuracy numeric(5,2) not null check (accuracy >= 0 and accuracy <= 100),
  consistency numeric(5,2) not null check (consistency >= 0 and consistency <= 100),
  correct_chars integer not null check (correct_chars >= 0),
  incorrect_chars integer not null check (incorrect_chars >= 0),
  total_chars integer not null check (total_chars >= 0),
  total_words integer not null check (total_words >= 0),
  error_rate numeric(5,2) not null check (error_rate >= 0 and error_rate <= 100),
  score integer not null default 0 check (score >= 0),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  is_personal_best boolean not null default false,
  is_leaderboard_eligible boolean not null default true,
  key_errors jsonb not null default '{}'::jsonb,
  wpm_timeline jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_typing_tests_user_created on public.typing_tests (user_id, created_at desc);
create index if not exists idx_typing_tests_user_mode on public.typing_tests (user_id, mode, target_duration_seconds);
create index if not exists idx_typing_tests_leaderboard on public.typing_tests (is_leaderboard_eligible, mode, target_duration_seconds, created_at desc, net_wpm desc);

-- ----------------------------------------------------------------------------
-- 5. PERSONAL BESTS
-- ----------------------------------------------------------------------------
create table if not exists public.personal_bests (
  user_id uuid not null references public.profiles (id) on delete cascade,
  mode text not null,
  target_duration_seconds integer not null,
  test_id uuid references public.typing_tests (id) on delete set null,
  net_wpm numeric(6,2) not null,
  gross_wpm numeric(6,2) not null,
  accuracy numeric(5,2) not null,
  consistency numeric(5,2) not null,
  achieved_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, mode, target_duration_seconds)
);

create index if not exists idx_personal_bests_user_wpm on public.personal_bests (user_id, net_wpm desc);

-- ----------------------------------------------------------------------------
-- 6. ACHIEVEMENTS & USER ACHIEVEMENTS
-- ----------------------------------------------------------------------------
create table if not exists public.achievements (
  id text primary key,
  title text not null,
  description text not null,
  category text not null check (category in ('speed','accuracy','consistency','endurance','streak','multiplayer','mastery')),
  rarity text not null check (rarity in ('common','rare','epic','legendary')),
  icon text not null,
  xp_reward integer not null default 50 check (xp_reward >= 0),
  criteria jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0
);

create table if not exists public.user_achievements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id text not null references public.achievements (id) on delete cascade,
  test_id uuid references public.typing_tests (id) on delete set null,
  unlocked_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, achievement_id)
);

-- ----------------------------------------------------------------------------
-- 7. DAILY CHALLENGES
-- ----------------------------------------------------------------------------
create table if not exists public.daily_challenges (
  challenge_date date not null,
  id text not null,
  title text not null,
  description text not null,
  metric text not null check (metric in ('tests','words','wpm','accuracy','streak')),
  target_value integer not null check (target_value > 0),
  xp_reward integer not null default 75 check (xp_reward >= 0),
  mode_filter text,
  primary key (challenge_date, id)
);

create table if not exists public.user_daily_challenges (
  user_id uuid not null references public.profiles (id) on delete cascade,
  challenge_date date not null,
  challenge_id text not null,
  progress integer not null default 0 check (progress >= 0),
  completed_at timestamptz,
  primary key (user_id, challenge_date, challenge_id),
  foreign key (challenge_date, challenge_id) references public.daily_challenges (challenge_date, id) on delete cascade
);

-- ----------------------------------------------------------------------------
-- 8. MULTIPLAYER RACE ROOMS, PARTICIPANTS & RESULTS
-- ----------------------------------------------------------------------------
create table if not exists public.race_rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null check (char_length(code) = 6),
  host_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 3 and 50),
  passage_id text not null,
  passage_text text not null,
  difficulty text not null default 'medium',
  max_players integer not null default 6 check (max_players between 2 and 12),
  is_private boolean not null default false,
  status text not null default 'lobby' check (status in ('lobby','countdown','racing','finished')),
  countdown_starts_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_race_rooms_status on public.race_rooms (status, is_private, created_at desc);

drop trigger if exists trg_race_rooms_updated_at on public.race_rooms;
create trigger trg_race_rooms_updated_at
  before update on public.race_rooms
  for each row execute function public.set_updated_at();

create table if not exists public.race_participants (
  room_id uuid not null references public.race_rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  display_name text not null,
  avatar_color text not null default '#8b5cf6',
  is_ready boolean not null default false,
  progress numeric(5,2) not null default 0 check (progress >= 0 and progress <= 100),
  net_wpm numeric(6,2) not null default 0 check (net_wpm >= 0 and net_wpm <= 300),
  accuracy numeric(5,2) not null default 100 check (accuracy >= 0 and accuracy <= 100),
  chars_typed integer not null default 0 check (chars_typed >= 0),
  finished_at timestamptz,
  placement integer check (placement is null or placement >= 1),
  joined_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (room_id, user_id)
);

create index if not exists idx_race_participants_user on public.race_participants (user_id);

drop trigger if exists trg_race_participants_updated_at on public.race_participants;
create trigger trg_race_participants_updated_at
  before update on public.race_participants
  for each row execute function public.set_updated_at();

create table if not exists public.race_results (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.race_rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  placement integer not null check (placement >= 1),
  net_wpm numeric(6,2) not null check (net_wpm >= 0 and net_wpm <= 300),
  accuracy numeric(5,2) not null check (accuracy >= 0 and accuracy <= 100),
  elapsed_seconds numeric(8,2) not null check (elapsed_seconds >= 0),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  unique (room_id, user_id)
);

create index if not exists idx_race_results_room_placement on public.race_results (room_id, placement);

-- Safely enable Realtime on multiplayer tables (idempotent)
do $$
declare
  tbl text;
begin
  foreach tbl in array array['race_rooms', 'race_participants', 'race_results']
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end;
$$;

-- ============================================================================
-- SECURITY HELPER (Prevents RLS infinite recursion between race tables)
-- ============================================================================
create or replace function public.can_view_race_room(p_room_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.race_rooms r
    where r.id = p_room_id
      and (
        r.is_private = false
        or r.host_id = p_user_id
        or exists (
          select 1
          from public.race_participants rp
          where rp.room_id = r.id and rp.user_id = p_user_id
        )
      )
  );
$$;

revoke all on function public.can_view_race_room(uuid, uuid) from public;
grant execute on function public.can_view_race_room(uuid, uuid) to anon, authenticated;

-- Restrict client updates on profiles to safe user-editable columns only
-- (Prevents authenticated users from modifying xp, level, or streaks directly)
revoke update on public.profiles from authenticated;
grant update (username, display_name, bio, avatar_color, country_code, preferences, is_public)
  on public.profiles to authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.user_stats enable row level security;
alter table public.typing_sessions enable row level security;
alter table public.typing_tests enable row level security;
alter table public.personal_bests enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.user_daily_challenges enable row level security;
alter table public.race_rooms enable row level security;
alter table public.race_participants enable row level security;
alter table public.race_results enable row level security;

-- Profiles
drop policy if exists "profiles_select_public_or_own" on public.profiles;
create policy "profiles_select_public_or_own"
  on public.profiles for select
  using (is_public = true or auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- User stats (written ONLY via service role)
drop policy if exists "user_stats_select_public_or_own" on public.user_stats;
create policy "user_stats_select_public_or_own"
  on public.user_stats for select
  using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = user_id and p.is_public = true)
  );

-- Typing sessions (private to owner)
drop policy if exists "typing_sessions_select_own" on public.typing_sessions;
create policy "typing_sessions_select_own"
  on public.typing_sessions for select
  using (auth.uid() = user_id);

-- Typing tests
drop policy if exists "typing_tests_select_own_or_public" on public.typing_tests;
create policy "typing_tests_select_own_or_public"
  on public.typing_tests for select
  using (
    auth.uid() = user_id
    or (
      is_leaderboard_eligible = true
      and exists (select 1 from public.profiles p where p.id = user_id and p.is_public = true)
    )
  );

-- Personal bests
drop policy if exists "personal_bests_select_public_or_own" on public.personal_bests;
create policy "personal_bests_select_public_or_own"
  on public.personal_bests for select
  using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = user_id and p.is_public = true)
  );

-- Achievements catalog
drop policy if exists "achievements_select_all" on public.achievements;
create policy "achievements_select_all"
  on public.achievements for select
  using (true);

-- User achievements
drop policy if exists "user_achievements_select_public_or_own" on public.user_achievements;
create policy "user_achievements_select_public_or_own"
  on public.user_achievements for select
  using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = user_id and p.is_public = true)
  );

-- Daily challenges
drop policy if exists "daily_challenges_select_all" on public.daily_challenges;
create policy "daily_challenges_select_all"
  on public.daily_challenges for select
  using (true);

drop policy if exists "user_daily_challenges_select_own" on public.user_daily_challenges;
create policy "user_daily_challenges_select_own"
  on public.user_daily_challenges for select
  using (auth.uid() = user_id);

-- Multiplayer (uses SECURITY DEFINER helper to avoid RLS infinite recursion)
drop policy if exists "race_rooms_select_public_or_participant" on public.race_rooms;
create policy "race_rooms_select_public_or_participant"
  on public.race_rooms for select
  using (public.can_view_race_room(id, auth.uid()));

drop policy if exists "race_participants_select_visible" on public.race_participants;
create policy "race_participants_select_visible"
  on public.race_participants for select
  using (public.can_view_race_room(room_id, auth.uid()));

drop policy if exists "race_results_select_visible" on public.race_results;
create policy "race_results_select_visible"
  on public.race_results for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.race_rooms r
      where r.id = room_id and r.is_private = false
    )
  );
