# TypeRush

**Master Your Speed. Own Every Keystroke.**

TypeRush is a production-quality typing speed gaming platform featuring a dark neon-violet interface, a precision typing engine, 7 functional game modes, an interactive QWERTY keyboard, rich Recharts analytics, XP/levels/achievements, global leaderboards, and multiplayer racing powered by Supabase (with an explicit local development fallback mode).

---

## Features

- **14 App Routes**: `/`, `/dashboard`, `/typing`, `/games`, `/practice`, `/statistics`, `/leaderboard`, `/multiplayer`, `/achievements`, `/profile`, `/settings`, `/login`, `/register`, `/reset-password`
- **Precision Typing Engine**: Real-time character validation, Gross WPM, Net WPM, CPM, Accuracy, Error Rate, Consistency variance, modifier/shortcut filtering, physical keyboard support, Backspace + Ctrl+Backspace word delete
- **Drift-Free Timer Engine**: 15s, 30s, 60s, 120s, and custom durations; starts strictly on the first valid keystroke; single interval guarantee; pause/resume/restart; auto-finish at zero
- **7 Game Modes**: Time Attack, Word Rush, Accuracy Challenge, Paragraph Challenge, Zen Mode, Survival Mode (5 lives), and Custom Practice
- **Interactive QWERTY Keyboard**: Live keypress animations, target key glow, correct/incorrect flashes, Shift/Ctrl/Alt visualization
- **Gamification**: XP, level curve, daily streaks, daily challenges, personal bests, and 18 performance-based achievements
- **Supabase Backend**: PostgreSQL schema with Row Level Security (RLS), Auth, Realtime multiplayer rooms, server-side anti-cheat session tokens, server-recomputed metrics, and rate limiting
- **Explicit Local Mode**: Works out of the box before Supabase keys are added—clearly labeled, never pretending local records are globally shared

---

## Quick Start (Local Development)

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are not configured, TypeRush runs cleanly in **Local Mode** using browser storage for profiles, typing history, XP, achievements, and a clearly labeled bot simulation in `/multiplayer`.

---

## Connecting Supabase (Production Cloud Backend)

1. Create a new project at [https://supabase.com](https://supabase.com).
2. In the Supabase SQL Editor, run the four migration files in order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rpc_and_views.sql`
   - `supabase/migrations/0003_seed_achievements.sql`
   - `supabase/migrations/0004_grants.sql`
3. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (**server-only**, never prefix with `NEXT_PUBLIC_`)
   - `NEXT_PUBLIC_APP_URL`
4. In Supabase Auth → URL Configuration, add `http://localhost:3000/auth/callback` (and your production Vercel URL) to Redirect URLs.
5. Restart `npm run dev`. The navbar **Local Mode** badge disappears automatically and `/api/health` reports `"backendMode": "supabase"`.

---

## Scripts

```bash
npm run dev        # Start Next.js dev server
npm run typecheck  # TypeScript strict check
npm run test       # Run unit tests (node --test)
npm run build      # Production build
npm run start      # Serve production build
```

---

## Documentation

- [Database Schema & RLS Guide](docs/DATABASE.md)
- [REST API Reference](docs/API.md)

## Deployment (Vercel)

1. Push this repository to GitHub.
2. Import the repository in Vercel.
3. Add the environment variables from `.env.example` in Vercel Project Settings.
4. Deploy — `vercel.json` is pre-configured with security headers and Next.js build settings.
