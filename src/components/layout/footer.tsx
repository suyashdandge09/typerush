import Link from 'next/link';
import { Zap } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.07] bg-[#050508] mt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-10 border-b border-white/[0.06]">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600">
                <Zap className="h-3.5 w-3.5 text-white fill-white/25" />
              </span>
              <span className="text-base font-bold tracking-[-0.02em] text-white">
                Type<span className="text-violet-400">Rush</span>
              </span>
            </Link>
            <p className="mt-3 text-xs text-zinc-400 leading-relaxed max-w-[240px]">
              Precision typing speed platform engineered for competitive racers, developers, and focused daily practice.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/[0.07] px-2.5 py-1 text-[11px] text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              All systems operational
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-300 mb-3">
              Platform
            </h3>
            <ul className="space-y-2.5 text-xs text-zinc-400">
              <li><Link href="/typing" className="hover:text-white transition">Typing Arena</Link></li>
              <li><Link href="/games" className="hover:text-white transition">Game Modes</Link></li>
              <li><Link href="/practice" className="hover:text-white transition">Practice Studio</Link></li>
              <li><Link href="/statistics" className="hover:text-white transition">Analytics</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-300 mb-3">
              Compete
            </h3>
            <ul className="space-y-2.5 text-xs text-zinc-400">
              <li><Link href="/multiplayer" className="hover:text-white transition">Multiplayer Races</Link></li>
              <li><Link href="/leaderboard" className="hover:text-white transition">Global Leaderboard</Link></li>
              <li><Link href="/achievements" className="hover:text-white transition">Achievements &amp; XP</Link></li>
              <li><Link href="/dashboard" className="hover:text-white transition">Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-300 mb-3">
              Account
            </h3>
            <ul className="space-y-2.5 text-xs text-zinc-400">
              <li><Link href="/register" className="hover:text-white transition">Create Account</Link></li>
              <li><Link href="/login" className="hover:text-white transition">Sign In</Link></li>
              <li><Link href="/profile" className="hover:text-white transition">Profile</Link></li>
              <li><Link href="/settings" className="hover:text-white transition">Preferences</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-zinc-500">
          <p>© {new Date().getFullYear()} TypeRush. Master Your Speed. Own Every Keystroke.</p>
          <p>Next.js 15 • TypeScript • Supabase • Vercel</p>
        </div>
      </div>
    </footer>
  );
}
