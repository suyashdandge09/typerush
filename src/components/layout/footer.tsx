import Link from 'next/link';
import { Zap } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-violet-500/15 bg-[#06060b]/90 mt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-blue-500">
              <Zap className="h-4 w-4 text-white" />
            </span>
            <span className="text-base font-bold text-white">
              Type<span className="text-violet-400">Rush</span>
            </span>
          </Link>
          <p className="mt-2 text-xs text-slate-400">
            Master Your Speed. Own Every Keystroke.
          </p>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400">
          <Link href="/typing" className="hover:text-white transition">Typing Test</Link>
          <Link href="/games" className="hover:text-white transition">Game Modes</Link>
          <Link href="/practice" className="hover:text-white transition">Practice Studio</Link>
          <Link href="/multiplayer" className="hover:text-white transition">Multiplayer</Link>
          <Link href="/leaderboard" className="hover:text-white transition">Leaderboard</Link>
          <Link href="/statistics" className="hover:text-white transition">Analytics</Link>
          <Link href="/achievements" className="hover:text-white transition">Achievements</Link>
          <Link href="/settings" className="hover:text-white transition">Settings</Link>
        </div>

        <p className="text-[11px] text-slate-500">
          © {new Date().getFullYear()} TypeRush. Built with Next.js &amp; Supabase.
        </p>
      </div>
    </footer>
  );
}
