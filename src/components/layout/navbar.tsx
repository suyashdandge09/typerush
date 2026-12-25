'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Gamepad2,
  Keyboard,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Swords,
  Trophy,
  User,
  Award,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { Badge, Button } from '@/components/ui/primitives';
import { cn, getInitials } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/typing', label: 'Type', icon: Keyboard },
  { href: '/games', label: 'Modes', icon: Gamepad2 },
  { href: '/practice', label: 'Practice', icon: Wrench },
  { href: '/multiplayer', label: 'Arena', icon: Swords },
  { href: '/leaderboard', label: 'Ranks', icon: Trophy },
  { href: '/statistics', label: 'Stats', icon: BarChart3 },
  { href: '/achievements', label: 'XP', icon: Award },
];

export function Navbar() {
  const pathname = usePathname();
  const { backendMode, isAuthenticated, profile, signOut } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-violet-500/15 bg-[#06060b]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-purple-600 to-blue-500 shadow-lg shadow-violet-500/30 group-hover:scale-105 transition">
            <Zap className="h-5 w-5 text-white fill-white/20" />
          </span>
          <div className="leading-none">
            <span className="block text-lg font-extrabold tracking-tight text-white">
              Type<span className="text-violet-400">Rush</span>
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-[0.18em] text-slate-400">
              Own Every Keystroke
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition',
                  active
                    ? 'text-white bg-violet-500/15 border border-violet-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {backendMode === 'local' && (
            <Badge variant="amber" className="hidden xl:inline-flex">
              Local Mode
            </Badge>
          )}

          <Link
            href="/dashboard"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition"
            title="Dashboard"
          >
            <LayoutDashboard className="h-4 w-4 text-violet-400" />
            <span className="hidden md:inline">Dashboard</span>
          </Link>

          <Link
            href="/settings"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition"
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="h-4 w-4" />
          </Link>

          {isAuthenticated ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-xl border border-violet-500/25 bg-[#12121f] pl-1.5 pr-3 py-1 hover:border-violet-400/50 transition"
              >
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: profile.avatarColor }}
                >
                  {getInitials(profile.displayName)}
                </span>
                <div className="leading-tight">
                  <span className="block text-xs font-semibold text-white max-w-[96px] truncate">
                    {profile.displayName}
                  </span>
                  <span className="block text-[10px] text-violet-300 font-mono">
                    LVL {profile.level}
                  </span>
                </div>
              </Link>
              <button
                onClick={() => void signOut()}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Log in
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Get Started</Button>
              </Link>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-violet-500/20 text-slate-200 hover:bg-white/5 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="lg:hidden overflow-hidden border-t border-violet-500/15 bg-[#0a0a14]"
          >
            <div className="px-4 py-4 grid grid-cols-2 gap-2">
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-200 bg-white/[0.03] hover:bg-violet-500/15"
              >
                <LayoutDashboard className="h-4 w-4 text-violet-400" />
                Dashboard
              </Link>
              {NAV_LINKS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition',
                      active
                        ? 'bg-violet-500/20 text-white border border-violet-500/35'
                        : 'text-slate-300 bg-white/[0.03] hover:bg-violet-500/15'
                    )}
                  >
                    <Icon className="h-4 w-4 text-violet-400" />
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/profile"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-200 bg-white/[0.03] hover:bg-violet-500/15"
              >
                <User className="h-4 w-4 text-violet-400" />
                Profile
              </Link>
              <Link
                href="/settings"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-200 bg-white/[0.03] hover:bg-violet-500/15"
              >
                <Settings className="h-4 w-4 text-violet-400" />
                Settings
              </Link>
            </div>
            <div className="px-4 pb-4 flex gap-2 border-t border-white/5 pt-3">
              {isAuthenticated ? (
                <Button variant="danger" size="sm" className="w-full" onClick={() => void signOut()}>
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              ) : (
                <>
                  <Link href="/login" onClick={() => setMobileOpen(false)} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      Log in
                    </Button>
                  </Link>
                  <Link href="/register" onClick={() => setMobileOpen(false)} className="flex-1">
                    <Button size="sm" className="w-full">
                      Create Account
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
