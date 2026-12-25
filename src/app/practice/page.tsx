'use client';

import React, { useMemo, useState } from 'react';
import { BookOpen, Code2, Flame, Play, Sparkles, Wand2 } from 'lucide-react';
import { CURATED_PASSAGES, PRACTICE_DRILLS, getWeakKeyDrill } from '@/lib/passages';
import { useApp } from '@/components/providers/app-provider';
import { TypingArena } from '@/components/typing/typing-arena';
import { Badge, Button, Card } from '@/components/ui/primitives';

export default function PracticePage() {
  const { stats } = useApp();
  const [customDraft, setCustomDraft] = useState(
    'TypeRush custom practice lets you paste speeches, documentation, essays, or source code to build targeted speed and muscle memory.'
  );
  const [activeText, setActiveText] = useState<string | null>(null);
  const [activeTitle, setActiveTitle] = useState<string>('Custom Practice');
  const [error, setError] = useState<string | null>(null);

  const weakKeys = useMemo(
    () =>
      Object.entries(stats.keyErrors)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([k]) => k),
    [stats.keyErrors]
  );

  const startCustomText = (text: string, title: string) => {
    const cleaned = text.trim();
    if (cleaned.length < 10) {
      setError('Please enter at least 10 characters to start a practice run.');
      return;
    }
    if (cleaned.length > 4000) {
      setError('Custom practice text is capped at 4,000 characters.');
      return;
    }
    setError(null);
    setActiveTitle(title);
    setActiveText(cleaned);
  };

  const launchWeakKeyDrill = () => {
    const drill = getWeakKeyDrill(weakKeys);
    startCustomText(
      drill,
      weakKeys.length > 0 ? `Weak Key Drill (${weakKeys.join(', ').toUpperCase()})` : 'Adaptive Flow Drill'
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Badge variant="amber" className="mb-2">Practice Studio</Badge>
          <h1 className="text-3xl font-bold text-white tracking-tight">Custom Text &amp; Targeted Drills</h1>
          <p className="text-sm text-slate-400 mt-1">
            Paste your own material, drill your weakest keys, or practice code snippets without leaderboard pressure.
          </p>
        </div>
        {activeText && (
          <Button variant="outline" size="sm" onClick={() => setActiveText(null)}>
            ← Back to Studio Library
          </Button>
        )}
      </div>

      {activeText ? (
        <TypingArena
          key={`${activeTitle}-${activeText.slice(0, 24)}`}
          initialMode="custom"
          customText={activeText}
          customTitle={activeTitle}
          compactModeSwitcher
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Custom Text Editor */}
          <Card className="lg:col-span-2 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Wand2 className="h-5 w-5 text-violet-400" />
                Paste Custom Text
              </h2>
              <span className="text-xs font-mono text-slate-400">{customDraft.length} / 4000</span>
            </div>
            <textarea
              value={customDraft}
              onChange={(e) => setCustomDraft(e.target.value)}
              rows={7}
              placeholder="Paste an article, notes, or code snippet here..."
              className="w-full rounded-xl border border-violet-500/25 bg-[#0a0a14] p-4 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-400 resize-y"
            />
            {error && <p className="text-xs text-rose-400">{error}</p>}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                Supports full WPM, accuracy, consistency, and weak-key diagnostics.
              </p>
              <Button onClick={() => startCustomText(customDraft, 'Custom Practice')}>
                <Play className="h-4 w-4" />
                Start Practice Session
              </Button>
            </div>
          </Card>

          {/* Weak Key Trainer */}
          <Card className="p-6 flex flex-col justify-between gap-5 border-violet-500/25">
            <div>
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Flame className="h-5 w-5 text-rose-400" />
                Weak-Key Generator
              </h2>
              <p className="text-sm text-slate-400 mt-1.5">
                Automatically builds a drill targeting the characters you miss most often across completed tests.
              </p>

              <div className="mt-4">
                {weakKeys.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {weakKeys.map((k) => (
                      <span
                        key={k}
                        className="rounded-lg border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 font-mono text-sm font-bold text-rose-200 uppercase"
                      >
                        {k === ' ' ? 'SPACE' : k}
                        <span className="ml-1.5 text-xs text-rose-400 font-normal">
                          ×{stats.keyErrors[k]}
                        </span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-white/10 p-4 text-xs text-slate-400">
                    No error profile recorded yet. Launch a default adaptive drill or finish a typing test to unlock personalized targeting.
                  </div>
                )}
              </div>
            </div>

            <Button onClick={launchWeakKeyDrill} variant="secondary" className="w-full">
              <Sparkles className="h-4 w-4 text-violet-400" />
              {weakKeys.length > 0 ? 'Drill My Weak Keys' : 'Start Adaptive Drill'}
            </Button>
          </Card>

          {/* Curated Drills */}
          <div className="lg:col-span-3">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-blue-400" />
              Focused Practice Drills
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {PRACTICE_DRILLS.map((drill) => (
                <Card key={drill.id} hover className="p-5 flex flex-col justify-between gap-4">
                  <div>
                    <Badge variant={drill.difficulty === 'code' ? 'blue' : drill.difficulty === 'easy' ? 'green' : 'violet'}>
                      {drill.difficulty}
                    </Badge>
                    <h3 className="mt-3 font-semibold text-white">{drill.title}</h3>
                    <p className="mt-1 text-xs text-slate-400">{drill.subtitle}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => startCustomText(drill.text, drill.title)}
                  >
                    Launch Drill
                  </Button>
                </Card>
              ))}
            </div>
          </div>

          {/* Code & Paragraph Library */}
          <div className="lg:col-span-3">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Code2 className="h-5 w-5 text-purple-400" />
              Curated Passages &amp; Code Snippets
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {CURATED_PASSAGES.map((p) => (
                <Card key={p.id} hover className="p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={p.difficulty === 'code' ? 'blue' : 'neutral'}>{p.category}</Badge>
                      <span className="text-[11px] font-mono text-slate-500">{p.text.length} chars</span>
                    </div>
                    <h3 className="mt-2.5 font-semibold text-white">{p.title}</h3>
                    <p className="mt-1.5 text-xs text-slate-400 font-mono line-clamp-3">{p.text}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => startCustomText(p.text, p.title)}
                  >
                    Practice Passage
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
