'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail, User, Zap } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { registerLocalAccount } from '@/lib/local-store';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { registerSchema } from '@/lib/validation';
import { Badge, Button, Card } from '@/components/ui/primitives';

export default function RegisterPage() {
  const router = useRouter();
  const { backendMode, setLocalProfileAndRefresh, refreshData, notify } = useApp();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;
    return score;
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const parsed = registerSchema.safeParse({ displayName, username, email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please review the form fields.');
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
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { username, display_name: displayName },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        if (data.session) {
          await refreshData();
          notify({ variant: 'success', title: 'Account created!', description: 'Welcome to TypeRush.' });
          router.push('/dashboard');
        } else {
          setSuccessMsg('Account created! Check your email inbox to confirm your address before logging in.');
        }
      } else {
        const res = registerLocalAccount({ email, password, username, displayName });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setLocalProfileAndRefresh(res.profile);
        notify({ variant: 'success', title: 'Local profile created!', description: 'Connect Supabase later to sync globally.' });
        router.push('/dashboard');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-md items-center px-4 py-12">
      <Card className="w-full p-7 border-violet-500/30">
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500 shadow-lg shadow-violet-500/30">
            <Zap className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Create your account</h1>
          <p className="text-sm text-slate-400 mt-1">Track WPM, unlock badges, and race worldwide</p>
          {backendMode === 'local' && (
            <Badge variant="amber" className="mt-3">Stored Locally (Dev Mode)</Badge>
          )}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Display Name</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full rounded-xl border border-violet-500/25 bg-[#0b0b14] pl-10 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Username</label>
            <input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="alex_types"
              className="w-full rounded-xl border border-violet-500/25 bg-[#0b0b14] px-3.5 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-violet-400"
            />
          </div>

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
                className="w-full rounded-xl border border-violet-500/25 bg-[#0b0b14] pl-10 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8+ chars, 1 uppercase, 1 number"
                className="w-full rounded-xl border border-violet-500/25 bg-[#0b0b14] pl-10 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-400"
              />
            </div>
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4].map((lvl) => (
                <span
                  key={lvl}
                  className="h-1 flex-1 rounded-full transition"
                  style={{
                    backgroundColor:
                      strength >= lvl
                        ? strength >= 4
                          ? '#22c55e'
                          : strength >= 3
                          ? '#8b5cf6'
                          : '#f59e0b'
                        : 'rgba(255,255,255,0.08)',
                  }}
                />
              ))}
            </div>
          </div>

          {error && <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}
          {successMsg && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">{successMsg}</p>}

          <Button type="submit" className="w-full" size="lg" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Already registered?{' '}
          <Link href="/login" className="text-violet-400 hover:text-violet-300 font-medium">
            Log in
          </Link>
        </p>
      </Card>
    </div>
  );
}
