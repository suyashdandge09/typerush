# TypeRush Database Schema

All migrations live in `supabase/migrations/` and target PostgreSQL via Supabase.

## Tables

| Table | Purpose | RLS |
|---|---|---|
| `profiles` | Public handle, display name, bio, XP, level, streaks, preferences | Public profiles readable by all; owner can update own row |
| `user_stats` | Server-aggregated totals, averages, bests, race wins, key error heatmap | Readable by owner or public profile owners; written via service role |
| `typing_sessions` | Single-use anti-cheat tokens issued before a test begins (SHA-256 passage hash + expiry) | Private to owner |
| `typing_tests` | Verified completed typing runs with telemetry timeline & score | Owner reads all; leaderboard-eligible public runs readable |
| `personal_bests` | Fastest Net WPM per `(user_id, mode, target_duration_seconds)` | Readable by owner or public profile owners |
| `achievements` | Official catalog of 18 unlockable badges | Readable by everyone |
| `user_achievements` | Unlocked badges per user with timestamp | Readable by owner or public profile owners |
| `daily_challenges` | Daily challenge definitions | Readable by everyone |
| `user_daily_challenges` | Per-user daily challenge progress | Private to owner |
| `race_rooms` | Multiplayer lobbies and race metadata (Realtime enabled) | Public rooms or participating users |
| `race_participants` | Live player state, ready flag, progress %, WPM (Realtime enabled) | Visible with parent room |
| `race_results` | Final placements and XP earned (Realtime enabled) | Visible for public rooms or owner |

## Migrations
1. `0001_initial_schema.sql` — Tables, indexes, `handle_new_user()` trigger, `can_view_race_room()` recursion-free RLS helper, Realtime publication, and RLS policies.
2. `0002_rpc_and_views.sql` — `public.get_leaderboard(...)` SQL function for deduplicated ranked leaderboards (UTC-aligned).
3. `0003_seed_achievements.sql` — Seeds all 18 official achievement definitions.
4. `0004_grants.sql` — Explicit least-privilege role grants (`anon`, `authenticated`, `service_role`) and column-level profile update restrictions.
