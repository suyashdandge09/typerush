'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { Button, Card } from '@/components/ui/primitives';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { backendMode, notify } = useApp();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (backendMode !== 'supabase') {
      setError('Supabase Auth is not configured in local development mode.');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: updateErr } = await supabase!.auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message);
        return;
      }
      notify({ variant: 'success', title: 'Password updated', description: 'You can now sign in with your new password.' });
      router.push('/login');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <Card className="w-full p-7 border-violet-500/30">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 border border-violet-500/30">
            <Lock className="h-5 w-5 text-violet-300" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Reset Password</h1>
            <p className="text-xs text-slate-400">Choose a strong new password</p>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <input
            type="password"
            required
            placeholder="New password (8+ characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-violet-500/25 bg-[#0b0b14] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-400"
          />
          <input
            type="password"
            required
            placeholder="Confirm new password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-xl border border-violet-500/25 bg-[#0b0b14] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-400"
          />
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
