'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail, Zap } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { loginLocalAccount } from '@/lib/local-store';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { loginSchema } from '@/lib/validation';
import { Badge, Button, Card } from '@/components/ui/primitives';

export default function LoginPage() {
  const router = useRouter();
  const { backendMode, setLocalProfileAndRefresh, refreshData, notify } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your credentials.');
      return;
    }

    setSubmitting(true);
    try {
      if (backendMode === 'supabase') {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) {
          setError('Supabase client unavailable.');
          return;
        }
        const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
        if (authErr) {
          setError(authErr.message);
          return;
        }
        await refreshData();
        notify({ variant: 'success', title: 'Welcome back!', description: 'Signed in to TypeRush Cloud.' });
        router.push('/dashboard');
      } else {
        const res = loginLocalAccount(email, password);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setLocalProfileAndRefresh(res.profile);
        notify({ variant: 'success', title: `Signed in as ${res.profile.displayName}` });
        router.push('/dashboard');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setError(null);
    setInfo(null);
    if (!email.includes('@')) {
      setError('Enter your email address above first.');
      return;
    }
    if (backendMode !== 'supabase') {
      setInfo('Password recovery emails require Supabase Auth credentials (.env.local).');
      return;
    }
    const supabase = getSupabaseBrowserClient();
    const { error: resetErr } = await supabase!.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (resetErr) setError(resetErr.message);
    else setInfo(`Password reset link sent to ${email}.`);
  };

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-md items-center px-4 py-12">
      <Card className="w-full p-7 border-violet-500/30">
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500 shadow-lg shadow-violet-500/30">
            <Zap className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Welcome back</h1>
          <p className="text-sm text-slate-400 mt-1">Sign in to continue your TypeRush streak</p>
          {backendMode === 'local' && (
            <Badge variant="amber" className="mt-3">Local Development Auth</Badge>
          )}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-violet-500/25 bg-[#0b0b14] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs text-slate-400">Password</label>
              <button
                type="button"
                onClick={() => void handleForgotPassword()}
                className="text-[11px] text-violet-400 hover:text-violet-300 cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-violet-500/25 bg-[#0b0b14] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400"
              />
            </div>
          </div>

          {error && <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}
          {info && <p className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-200">{info}</p>}

          <Button type="submit" className="w-full" size="lg" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Log In'}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="text-violet-400 hover:text-violet-300 font-medium">
            Create one
          </Link>
        </p>
      </Card>
    </div>
  );
}
