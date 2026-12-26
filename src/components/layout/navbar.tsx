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
  Moon,
  Settings,
  Sun,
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
  const { backendMode, isAuthenticated, profile, preferences, updatePreferences, signOut } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isLight = preferences.theme === 'light';
  const toggleTheme = () => void updatePreferences({ theme: isLight ? 'dark' : 'light' });

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.07] bg-[#050508]/78 backdrop-blur-2xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_16px_-4px_rgba(124,58,237,0.75)] group-hover:scale-105 transition-transform">
            <Zap className="h-4 w-4 text-white fill-white/25" />
          </span>
          <span className="text-[17px] font-bold tracking-[-0.025em] text-white">
            Type<span className="text-violet-400">Rush</span>
          </span>
        </Link>

        {/* Desktop Nav Pill */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-0.5 rounded-full border border-white/[0.07] bg-white/[0.025] p-1"
        >
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors',
                  active ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white/[0.09] border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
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
            className={cn(
              'hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition',
              pathname === '/dashboard'
                ? 'text-white bg-white/[0.08]'
                : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
            )}
            title="Dashboard"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-violet-400" />
            <span className="hidden md:inline">Dashboard</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
            title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {isLight ? <Moon className="h-4 w-4 text-violet-600" /> : <Sun className="h-4 w-4 text-amber-300" />}
          </button>

          <Link
            href="/settings"
            className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition"
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="h-4 w-4" />
          </Link>

          {isAuthenticated ? (
            <div className="hidden sm:flex items-center gap-1.5 pl-1 border-l border-white/10">
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-full border border-white/10 bg-[#101018] pl-1 pr-3 py-1 hover:border-violet-400/45 transition"
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ backgroundColor: profile.avatarColor }}
                >
                  {getInitials(profile.displayName)}
                </span>
                <div className="leading-none">
                  <span className="block text-xs font-semibold text-white max-w-[92px] truncate">
                    {profile.displayName}
                  </span>
                  <span className="block text-[9px] text-violet-300 font-mono mt-0.5">
                    LVL {profile.level}
                  </span>
                </div>
              </Link>
              <button
                onClick={() => void signOut()}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5 pl-1 border-l border-white/10">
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
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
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
            className="lg:hidden overflow-hidden border-t border-white/[0.07] bg-[#08080e]"
          >
            <div className="px-4 py-4 grid grid-cols-2 gap-2">
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-zinc-200 bg-white/[0.03] border border-white/[0.06] hover:border-violet-400/30"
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
                      'flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition border',
                      active
                        ? 'bg-violet-500/15 text-white border-violet-400/35'
                        : 'text-zinc-300 bg-white/[0.03] border-white/[0.06] hover:border-violet-400/30'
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
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-zinc-200 bg-white/[0.03] border border-white/[0.06]"
              >
                <User className="h-4 w-4 text-violet-400" />
                Profile
              </Link>
              <Link
                href="/settings"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-zinc-200 bg-white/[0.03] border border-white/[0.06]"
              >
                <Settings className="h-4 w-4 text-violet-400" />
                Settings
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="col-span-2 flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm text-zinc-200 bg-white/[0.03] border border-white/[0.06] cursor-pointer"
              >
                {isLight ? <Moon className="h-4 w-4 text-violet-600" /> : <Sun className="h-4 w-4 text-amber-300" />}
                {isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              </button>
            </div>
            <div className="px-4 pb-4 flex gap-2 border-t border-white/[0.06] pt-3">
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
