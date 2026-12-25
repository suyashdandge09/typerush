'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Award, Flame, Save, Trophy, User } from 'lucide-react';
import { GAME_MODES } from '@/lib/game-modes';
import { getLevelFromXp } from '@/lib/gamification';
import { useApp } from '@/components/providers/app-provider';
import { Badge, Button, Card, ProgressBar, StatTile } from '@/components/ui/primitives';
import { getInitials } from '@/lib/utils';

const AVATAR_COLORS = ['#8b5cf6', '#a855f7', '#6366f1', '#3b82f6', '#06b6d4', '#10b981', '#f43f5e', '#f59e0b'];

export default function ProfilePage() {
  const { backendMode, isAuthenticated, profile, stats, personalBests, unlockedAchievements, setLocalProfileAndRefresh, notify, refreshData } = useApp();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [avatarColor, setAvatarColor] = useState(profile.avatarColor);
  const [saving, setSaving] = useState(false);

  const levelInfo = getLevelFromXp(profile.xp);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (backendMode === 'supabase' && isAuthenticated) {
        const res = await fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ displayName, username, bio, avatarColor }),
        });
        const data = await res.json();
        if (!res.ok) {
          notify({ variant: 'error', title: 'Update failed', description: data.error });
          return;
        }
        await refreshData();
        notify({ variant: 'success', title: 'Profile saved', description: 'Your cloud profile has been updated.' });
      } else {
        setLocalProfileAndRefresh({
          ...profile,
          displayName: displayName.trim() || profile.displayName,
          username: username.trim() || profile.username,
          bio,
          avatarColor,
        });
        notify({ variant: 'success', title: 'Profile saved locally' });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Header Banner */}
      <Card className="p-6 sm:p-8 border-violet-500/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div
              className="flex h-20 w-20 items-center justify-center rounded-2xl text-2xl font-extrabold text-white shadow-xl"
              style={{ backgroundColor: avatarColor }}
            >
              {getInitials(displayName || profile.displayName)}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl font-bold text-white">{profile.displayName}</h1>
                <Badge variant="violet">LVL {levelInfo.level}</Badge>
              </div>
              <p className="text-sm text-slate-400 font-mono">@{profile.username}</p>
              {profile.bio && <p className="text-xs text-slate-300 mt-1.5 max-w-md">{profile.bio}</p>}
            </div>
          </div>

          <div className="w-full sm:w-52 space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-violet-300">{profile.xp} XP</span>
              <span className="text-slate-400">{levelInfo.progressPercent}%</span>
            </div>
            <ProgressBar value={levelInfo.currentLevelXp} max={levelInfo.nextLevelXp} />
            <p className="text-[11px] text-slate-500 text-right">Next level in {levelInfo.nextLevelXp - levelInfo.currentLevelXp} XP</p>
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Best WPM" value={stats.bestNetWpm} icon={<Trophy className="h-4 w-4 text-amber-300" />} accent="text-gradient-purple" />
        <StatTile label="Tests Played" value={stats.totalTests} icon={<User className="h-4 w-4" />} />
        <StatTile label="Best Streak" value={`${profile.longestStreak}d`} icon={<Flame className="h-4 w-4 text-amber-300" />} accent="text-amber-300" />
        <StatTile label="Badges" value={Object.keys(unlockedAchievements).length} icon={<Award className="h-4 w-4 text-emerald-400" />} accent="text-emerald-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Edit Profile Form */}
        <Card className="lg:col-span-3 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Profile Identity</h2>
          <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Display Name</label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={40}
                  className="w-full rounded-xl border border-violet-500/25 bg-[#0b0b14] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Username</label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={24}
                  className="w-full rounded-xl border border-violet-500/25 bg-[#0b0b14] px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-violet-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                maxLength={240}
                placeholder="Share your keyboard setup or typing goal..."
                className="w-full rounded-xl border border-violet-500/25 bg-[#0b0b14] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-400 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-2">Avatar Accent</label>
              <div className="flex flex-wrap gap-2">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAvatarColor(c)}
                    className="h-8 w-8 rounded-lg transition cursor-pointer"
                    style={{
                      backgroundColor: c,
                      outline: avatarColor === c ? '2px solid white' : 'none',
                      outlineOffset: '2px',
                    }}
                    aria-label={`Select color ${c}`}
                  />
                ))}
              </div>
            </div>

            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </Card>

        {/* Personal Records */}
        <Card className="lg:col-span-2 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Personal Bests</h2>
            <Link href="/achievements" className="text-xs text-violet-400 hover:text-violet-300">Badges →</Link>
          </div>
          {personalBests.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No records logged yet. Play a typing test to set your first benchmark.</p>
          ) : (
            <div className="space-y-2.5">
              {personalBests.map((pb) => (
                <div key={`${pb.mode}-${pb.targetDurationSeconds}`} className="flex items-center justify-between rounded-xl border border-white/5 bg-[#0b0b14] px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-white">{GAME_MODES[pb.mode]?.shortName ?? pb.mode}</p>
                    <p className="text-[11px] text-slate-400">{pb.targetDurationSeconds > 0 ? `${pb.targetDurationSeconds}s` : 'Untimed'} • {pb.accuracy}% acc</p>
                  </div>
                  <span className="font-mono font-bold text-amber-300">{pb.netWpm} WPM</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
