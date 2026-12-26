'use client';

import React, { useState } from 'react';
import { Download, Keyboard, Moon, Palette, Shield, Sun, Trash2, Volume2 } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { exportLocalDataJson, resetAllLocalData } from '@/lib/local-store';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { Badge, Button, Card, Modal } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const { backendMode, isAuthenticated, profile, preferences, updatePreferences, refreshData, notify } = useApp();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleToggle = (key: keyof typeof preferences) => {
    void updatePreferences({ [key]: !preferences[key] });
  };

  const handleExport = () => {
    const json = exportLocalDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `typerush-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify({ variant: 'success', title: 'Data exported', description: 'Saved JSON backup of your local records.' });
  };

  const handleResetLocal = async () => {
    resetAllLocalData();
    setConfirmResetOpen(false);
    await refreshData();
    notify({ variant: 'info', title: 'Local data cleared' });
  };

  const handlePasswordReset = async () => {
    if (backendMode !== 'supabase' || !profile.email) {
      notify({
        variant: 'info',
        title: 'Supabase required',
        description: 'Password reset emails are dispatched when Supabase Auth is configured.',
      });
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.auth.resetPasswordForEmail(profile.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      notify({ variant: 'error', title: 'Reset failed', description: error.message });
    } else {
      notify({ variant: 'success', title: 'Reset email sent', description: `Check ${profile.email} for your recovery link.` });
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div>
        <Badge variant="violet" className="mb-2">Preferences</Badge>
        <h1 className="text-3xl font-bold text-white tracking-tight">Settings</h1>
        <p className="text-sm text-slate-400 mt-1">
          Tune audio feedback, caret style, typography, accessibility, and account controls.
        </p>
      </div>

      {/* Appearance (Dark / Light Mode) */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-semibold text-white flex items-center gap-2">
          <Palette className="h-4 w-4 text-violet-400" />
          Appearance
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => void updatePreferences({ theme: 'dark' })}
            className={cn(
              'flex items-center gap-3 rounded-xl border p-4 text-left transition cursor-pointer',
              preferences.theme !== 'light'
                ? 'border-violet-400 bg-violet-500/15'
                : 'border-white/10 bg-[#0b0b14] hover:border-violet-400/40'
            )}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0d0d16] border border-white/10 text-amber-300">
              <Moon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">Dark Mode</p>
              <p className="text-[11px] text-slate-400">Deep obsidian &amp; violet</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => void updatePreferences({ theme: 'light' })}
            className={cn(
              'flex items-center gap-3 rounded-xl border p-4 text-left transition cursor-pointer',
              preferences.theme === 'light'
                ? 'border-violet-500 bg-violet-500/15'
                : 'border-white/10 bg-[#0b0b14] hover:border-violet-400/40'
            )}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-200 text-violet-600">
              <Sun className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">Light Mode</p>
              <p className="text-[11px] text-slate-400">Crisp daylight canvas</p>
            </div>
          </button>
        </div>
      </Card>

      {/* Typing Display */}
      <Card className="p-6 space-y-5">
        <h2 className="text-base font-semibold text-white flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-violet-400" />
          Typing Engine &amp; Caret
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ToggleRow label="Virtual QWERTY Keyboard" description="Show live interactive keyboard below the canvas" checked={preferences.showVirtualKeyboard} onToggle={() => handleToggle('showVirtualKeyboard')} />
          <ToggleRow label="Live WPM Counter" description="Display real-time Net WPM while typing" checked={preferences.showLiveWpm} onToggle={() => handleToggle('showLiveWpm')} />
          <ToggleRow label="Live Timer" description="Show remaining or elapsed clock during runs" checked={preferences.showLiveTimer} onToggle={() => handleToggle('showLiveTimer')} />
          <ToggleRow label="Reduced Motion" description="Minimize transitions and caret animations" checked={preferences.reducedMotion} onToggle={() => handleToggle('reducedMotion')} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/10">
          <div>
            <label className="block text-xs text-slate-400 mb-2">Caret Style</label>
            <div className="flex gap-2">
              {(['line', 'block', 'underline'] as const).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => void updatePreferences({ caretStyle: style })}
                  className={cn(
                    'flex-1 rounded-lg py-2 text-xs capitalize border transition cursor-pointer',
                    preferences.caretStyle === style
                      ? 'border-violet-400 bg-violet-500/20 text-white'
                      : 'border-white/10 text-slate-400 hover:text-white'
                  )}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-2">Passage Font Size</label>
            <div className="flex gap-2">
              {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => void updatePreferences({ fontSize: sz })}
                  className={cn(
                    'flex-1 rounded-lg py-2 text-xs uppercase font-mono border transition cursor-pointer',
                    preferences.fontSize === sz
                      ? 'border-violet-400 bg-violet-500/20 text-white'
                      : 'border-white/10 text-slate-400 hover:text-white'
                  )}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Sound Feedback */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-semibold text-white flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-blue-400" />
          Audio Feedback
        </h2>
        <ToggleRow label="Mechanical Key Sounds" description="Synthesized low-latency clicks via Web Audio API" checked={preferences.soundEnabled} onToggle={() => handleToggle('soundEnabled')} />
        <div>
          <div className="flex justify-between text-xs text-slate-400 mb-1.5">
            <span>Volume</span>
            <span className="font-mono text-white">{Math.round(preferences.soundVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={preferences.soundVolume}
            onChange={(e) => void updatePreferences({ soundVolume: Number(e.target.value) })}
            className="w-full accent-violet-500 cursor-pointer"
          />
        </div>
      </Card>

      {/* Visual Intensity */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-semibold text-white flex items-center gap-2">
          <Palette className="h-4 w-4 text-purple-400" />
          Default Test Options
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ToggleRow label="Punctuation by Default" description="Enable commas, periods, and capitals in word streams" checked={preferences.includePunctuation} onToggle={() => handleToggle('includePunctuation')} />
          <ToggleRow label="Numbers by Default" description="Mix numbers into randomized typing runs" checked={preferences.includeNumbers} onToggle={() => handleToggle('includeNumbers')} />
        </div>
      </Card>

      {/* Security & Data */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-semibold text-white flex items-center gap-2">
          <Shield className="h-4 w-4 text-emerald-400" />
          Account &amp; Data Management
        </h2>
        <div className="flex flex-wrap gap-3">
          {isAuthenticated && backendMode === 'supabase' && (
            <Button variant="secondary" size="sm" onClick={() => void handlePasswordReset()}>
              Send Password Reset Email
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4" />
            Export Local Data (JSON)
          </Button>
          <Button variant="danger" size="sm" onClick={() => setConfirmResetOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Clear Local Data
          </Button>
        </div>
      </Card>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Clear all local data?"
        description="This permanently removes locally stored typing history, personal bests, and cached preferences from this browser."
      >
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="ghost" onClick={() => setConfirmResetOpen(false)}>Cancel</Button>
          <Button variant="danger" onClick={() => void handleResetLocal()}>Yes, Clear Data</Button>
        </div>
      </Modal>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/5 bg-[#0b0b14] p-3.5">
      <div>
        <p className="text-sm font-medium text-white">{label}</p>
        <p className="text-[11px] text-slate-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition cursor-pointer',
          checked ? 'bg-violet-500 border-violet-400' : 'bg-slate-800 border-slate-600'
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 transform rounded-full bg-white transition',
            checked ? 'translate-x-6' : 'translate-x-1'
          )}
        />
      </button>
    </div>
  );
}
