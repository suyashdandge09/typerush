# TypeRush API Reference

All API routes return JSON. Protected endpoints verify the Supabase Auth cookie session server-side. Mutating endpoints enforce Zod input validation and sliding-window rate limiting.

## Health
- **`GET /api/health`** — Returns backend status (`supabase` vs `local`) without exposing any secret values.

## Typing Sessions & Verification
- **`POST /api/sessions/start`** — Creates a server-side `typing_sessions` row with a SHA-256 passage hash and nonce. Body: `{ mode, durationSeconds, difficulty, includePunctuation, includeNumbers, passageId? }`.
- **`POST /api/tests/submit`** *(Auth required)* — Submits a completed run (`sessionId`, `typedText`, `elapsedMs`, keystroke counts, `keyErrors`, `samples`). Server verifies ownership, single-use session consumption, passage hash, wall-clock age, recalculates **all** metrics (Gross/Net WPM, CPM, Accuracy, Consistency), updates `user_stats`, `personal_bests`, streaks, XP/level, and unlocks achievements.
- **`GET /api/tests/history?mode=all&limit=30&offset=0`** *(Auth required)* — Paginated typing history.
- **`GET /api/stats`** *(Auth required)* — Aggregated `user_stats` and `personal_bests`.

## Leaderboards
- **`GET /api/leaderboard?period=all_time&mode=time-attack&duration=60&limit=50`** — Public ranked query invoking `public.get_leaderboard(...)`. Deduplicates to each player's best eligible run for the requested period (`daily`, `weekly`, `monthly`, `all_time`).

## Profile & Achievements
- **`GET /api/profile`** / **`PATCH /api/profile`** *(Auth required)* — Read or update display name, username, bio, avatar accent, privacy, and preferences.
- **`GET /api/achievements`** — Returns the 18 official achievement definitions plus the signed-in user's unlock timestamps.

## Multiplayer Races
- **`GET /api/multiplayer/rooms`** — Lists open public lobby rooms.
- **`POST /api/multiplayer/rooms`** *(Auth required)* — Creates a room with a unique 6-character code and server-selected passage.
- **`GET /api/multiplayer/rooms/[code]`** — Fetches room metadata and participants.
- **`POST /api/multiplayer/rooms/[code]/join`** *(Auth required)* — Joins an open lobby room.
- **`POST /api/multiplayer/rooms/[code]/ready`** *(Auth required)* — Toggles ready state; starts countdown automatically when all participants (2+) are ready.
- **`POST /api/multiplayer/rooms/[code]/progress`** *(Auth required)* — Updates clamped live progress percentage, WPM, and accuracy.
- **`POST /api/multiplayer/rooms/[code]/finish`** *(Auth required)* — Server-validates final typed text, assigns race placement, records `race_results`, and updates win counters.
