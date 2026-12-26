'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Crown,
  LogOut,
  Plus,
  RefreshCw,
  Swords,
  Users,
} from 'lucide-react';
import type { DifficultyLevel, RaceParticipant, RaceRoom } from '@/types';
import { getPassageForMode } from '@/lib/passages';
import { recordLocalRaceResult } from '@/lib/local-store';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  calculateAccuracy,
  calculateNetWpm,
  diffTypedInput,
  evaluateTypedText,
  isPrintableTypingKey,
} from '@/lib/typing-engine';
import { generateRoomCode, cn, getInitials } from '@/lib/utils';
import { useApp } from '@/components/providers/app-provider';
import { Badge, Button, Card, EmptyState, ProgressBar } from '@/components/ui/primitives';

export default function MultiplayerPage() {
  const { backendMode, isAuthenticated, profile, notify } = useApp();

  const [rooms, setRooms] = useState<RaceRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<RaceRoom | null>(null);
  const [roomName, setRoomName] = useState('Velocity Sprint');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [joinCode, setJoinCode] = useState('');
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Race state
  const [countdown, setCountdown] = useState<number | null>(null);
  const [typedText, setTypedText] = useState('');
  const [raceStartAt, setRaceStartAt] = useState<number | null>(null);
  const [keystrokes, setKeystrokes] = useState(0);
  const [correctKeys, setCorrectKeys] = useState(0);
  const [finished, setFinished] = useState(false);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const botTimerRef = useRef<number | null>(null);
  const lastProgressPushRef = useRef<number>(0);

  const fetchCloudRooms = useCallback(async () => {
    if (backendMode !== 'supabase') return;
    setLoadingRooms(true);
    try {
      const res = await fetch('/api/multiplayer/rooms');
      if (res.ok) {
        const data = await res.json();
        setRooms(data.rooms ?? []);
      }
    } finally {
      setLoadingRooms(false);
    }
  }, [backendMode]);

  useEffect(() => {
    void fetchCloudRooms();
  }, [fetchCloudRooms]);

  // Supabase Realtime subscription when inside a cloud room
  useEffect(() => {
    if (!activeRoom || activeRoom.isLocalSimulation || backendMode !== 'supabase') return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const refreshRoom = async () => {
      const res = await fetch(`/api/multiplayer/rooms/${activeRoom.code}`);
      if (res.ok) {
        const data = await res.json();
        if (data.room) setActiveRoom(data.room);
      }
    };

    const channel = supabase
      .channel(`room-${activeRoom.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'race_rooms', filter: `id=eq.${activeRoom.id}` }, refreshRoom)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'race_participants', filter: `room_id=eq.${activeRoom.id}` }, refreshRoom)
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [activeRoom?.id, activeRoom?.code, activeRoom?.isLocalSimulation, backendMode]);

  // Cleanup bot simulator timer on leave/unmount
  useEffect(() => {
    return () => {
      if (botTimerRef.current !== null) window.clearInterval(botTimerRef.current);
    };
  }, []);

  const handleCreateCloudRoom = async () => {
    if (!isAuthenticated) {
      notify({ variant: 'error', title: 'Sign in required', description: 'Log in to create a cloud multiplayer room.' });
      return;
    }
    const res = await fetch('/api/multiplayer/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: roomName, difficulty, maxPlayers: 6, isPrivate: false }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify({ variant: 'error', title: 'Failed to create room', description: data.error });
      return;
    }
    setActiveRoom(data.room);
    resetRaceState();
  };

  const handleJoinCloudRoom = async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (clean.length !== 6) {
      notify({ variant: 'error', title: 'Invalid code', description: 'Enter a 6-character room code.' });
      return;
    }
    const res = await fetch(`/api/multiplayer/rooms/${clean}/join`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      notify({ variant: 'error', title: 'Could not join room', description: data.error });
      return;
    }
    setActiveRoom(data.room);
    resetRaceState();
  };

  const startLocalSimulationRoom = () => {
    const passage = getPassageForMode({ mode: 'paragraph', difficulty, seed: `sim-${Date.now()}` });
    const roomId = `local-room-${Date.now()}`;
    const code = generateRoomCode();
    const simRoom: RaceRoom = {
      id: roomId,
      code,
      hostId: profile.id,
      name: `${roomName} (Local Simulation)`,
      passageId: passage.id,
      passageText: passage.text,
      difficulty,
      maxPlayers: 3,
      isPrivate: true,
      status: 'lobby',
      isLocalSimulation: true,
      createdAt: new Date().toISOString(),
      participants: [
        {
          roomId,
          userId: profile.id,
          displayName: profile.displayName,
          avatarColor: profile.avatarColor,
          isReady: false,
          progress: 0,
          netWpm: 0,
          accuracy: 100,
          charsTyped: 0,
        },
        {
          roomId,
          userId: 'sim-bot-nova',
          displayName: 'Nova Bot (Simulated)',
          avatarColor: '#3b82f6',
          isReady: true,
          isBot: true,
          progress: 0,
          netWpm: 0,
          accuracy: 98,
          charsTyped: 0,
        },
        {
          roomId,
          userId: 'sim-bot-pulse',
          displayName: 'Pulse Bot (Simulated)',
          avatarColor: '#a855f7',
          isReady: true,
          isBot: true,
          progress: 0,
          netWpm: 0,
          accuracy: 96,
          charsTyped: 0,
        },
      ],
    };
    setActiveRoom(simRoom);
    resetRaceState();
  };

  const resetRaceState = () => {
    if (botTimerRef.current !== null) {
      window.clearInterval(botTimerRef.current);
      botTimerRef.current = null;
    }
    setCountdown(null);
    setTypedText('');
    setRaceStartAt(null);
    setKeystrokes(0);
    setCorrectKeys(0);
    setFinished(false);
  };

  const startCountdownAndRace = useCallback((room: RaceRoom) => {
    setActiveRoom((prev) => (prev ? { ...prev, status: 'countdown' } : null));
    let count = 3;
    setCountdown(count);
    const cdTimer = window.setInterval(() => {
      count--;
      if (count <= 0) {
        window.clearInterval(cdTimer);
        setCountdown(null);
        const startTime = Date.now();
        setRaceStartAt(startTime);
        setActiveRoom((prev) => (prev ? { ...prev, status: 'racing', startedAt: new Date(startTime).toISOString() } : null));
        window.setTimeout(() => inputRef.current?.focus(), 40);

        if (room.isLocalSimulation) {
          const totalLen = room.passageText.length;
          botTimerRef.current = window.setInterval(() => {
            setActiveRoom((prev) => {
              if (!prev || prev.status !== 'racing') return prev;
              const elapsedMin = Math.max(0.01, (Date.now() - startTime) / 60000);
              const nextParticipants = prev.participants.map((p) => {
                if (!p.isBot || p.finishedAt) return p;
                const targetWpm = p.userId === 'sim-bot-nova' ? 68 : 54;
                const charsPerSec = (targetWpm * 5) / 60;
                const nextChars = Math.min(totalLen, p.charsTyped + charsPerSec * 0.25 + (Math.random() - 0.35) * 1.4);
                const progress = Math.min(100, Math.round((nextChars / totalLen) * 1000) / 10);
                const netWpm = Math.round(((nextChars / 5) / elapsedMin) * 10) / 10;
                const done = progress >= 100;
                const takenPlacements = prev.participants.filter((x) => x.placement != null).length;
                return {
                  ...p,
                  charsTyped: Math.round(nextChars),
                  progress,
                  netWpm,
                  finishedAt: done ? new Date().toISOString() : null,
                  placement: done ? takenPlacements + 1 : null,
                };
              });
              const allDone = nextParticipants.every((p) => Boolean(p.finishedAt));
              return {
                ...prev,
                status: allDone ? 'finished' : 'racing',
                participants: nextParticipants,
              };
            });
          }, 250);
        }
      } else {
        setCountdown(count);
      }
    }, 1000);
  }, []);

  const handleReadyToggle = async () => {
    if (!activeRoom) return;
    if (activeRoom.isLocalSimulation) {
      setActiveRoom((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          participants: prev.participants.map((p) =>
            p.userId === profile.id ? { ...p, isReady: true } : p
          ),
        };
      });
      startCountdownAndRace(activeRoom);
      return;
    }

    const me = activeRoom.participants.find((p) => p.userId === profile.id);
    const res = await fetch(`/api/multiplayer/rooms/${activeRoom.code}/ready`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isReady: !me?.isReady }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.allReady) startCountdownAndRace(activeRoom);
    }
  };

  const applyRaceUpdate = async (nextTyped: string, nextKeys: number, nextCorrect: number) => {
    if (!activeRoom || activeRoom.status !== 'racing' || finished) return;
    setTypedText(nextTyped);
    setKeystrokes(nextKeys);
    setCorrectKeys(nextCorrect);

    const elapsedMs = raceStartAt ? Math.max(500, Date.now() - raceStartAt) : 500;
    const evalRes = evaluateTypedText(activeRoom.passageText, nextTyped);
    const wpm = calculateNetWpm(nextTyped.length, evalRes.uncorrectedErrors, elapsedMs);
    const acc = calculateAccuracy(nextCorrect, nextKeys);
    const progress = Math.min(100, Math.round((nextTyped.length / activeRoom.passageText.length) * 1000) / 10);

    if (activeRoom.isLocalSimulation) {
      setActiveRoom((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          participants: prev.participants.map((p) =>
            p.userId === profile.id
              ? { ...p, charsTyped: nextTyped.length, progress, netWpm: wpm, accuracy: acc }
              : p
          ),
        };
      });
    } else if (Date.now() - lastProgressPushRef.current > 450) {
      lastProgressPushRef.current = Date.now();
      void fetch(`/api/multiplayer/rooms/${activeRoom.code}/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ charsTyped: nextTyped.length, netWpm: wpm, accuracy: acc }),
      });
    }

    if (nextTyped.length >= activeRoom.passageText.length) {
      setFinished(true);
      if (activeRoom.isLocalSimulation) {
        setActiveRoom((prev) => {
          if (!prev) return null;
          const taken = prev.participants.filter((p) => p.placement != null).length;
          const myPlacement = taken + 1;
          recordLocalRaceResult(myPlacement === 1);
          const nextParticipants = prev.participants.map((p) =>
            p.userId === profile.id
              ? { ...p, progress: 100, netWpm: wpm, accuracy: acc, finishedAt: new Date().toISOString(), placement: myPlacement }
              : p
          );
          return {
            ...prev,
            status: 'finished',
            participants: nextParticipants,
          };
        });
        if (botTimerRef.current !== null) {
          window.clearInterval(botTimerRef.current);
          botTimerRef.current = null;
        }
      } else {
        const res = await fetch(`/api/multiplayer/rooms/${activeRoom.code}/finish`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            typedText: nextTyped,
            elapsedMs: Math.round(elapsedMs),
            correctKeystrokes: nextCorrect,
            totalKeystrokes: nextKeys,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          notify({
            variant: 'success',
            title: `Race Finished — Place #${data.placement}!`,
            description: `${data.netWpm} Net WPM • +${data.xpEarned} XP`,
          });
        }
      }
    }
  };

  const handleRaceKeyDown = async (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!activeRoom || activeRoom.status !== 'racing' || finished) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      setTypedText((p) => p.slice(0, -1));
      return;
    }
    if (
      !isPrintableTypingKey({
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        isComposing: e.nativeEvent.isComposing,
      })
    ) {
      return;
    }
    e.preventDefault();

    const ch = e.key === 'Enter' ? '\n' : e.key;
    if (typedText.length >= activeRoom.passageText.length) return;
    const expected = activeRoom.passageText[typedText.length];
    await applyRaceUpdate(typedText + ch, keystrokes + 1, correctKeys + (ch === expected ? 1 : 0));
  };

  // Handles Android/iOS soft keyboards where keydown sends "Unidentified"
  const handleRaceChange = async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!activeRoom || activeRoom.status !== 'racing' || finished) return;
    const diff = diffTypedInput(typedText, e.target.value, activeRoom.passageText.length);
    if (diff.kind === 'noop') return;
    if (diff.kind === 'delete') {
      setTypedText(diff.nextValue);
      return;
    }
    let addedCorrect = 0;
    for (let i = 0; i < diff.inserted.length; i++) {
      if (diff.inserted[i] === activeRoom.passageText[diff.startIndex + i]) addedCorrect++;
    }
    await applyRaceUpdate(diff.nextValue, keystrokes + diff.inserted.length, correctKeys + addedCorrect);
  };

  const standings = useMemo<RaceParticipant[]>(() => {
    if (!activeRoom) return [];
    return [...activeRoom.participants].sort((a, b) => {
      if (a.placement && b.placement) return a.placement - b.placement;
      if (a.placement) return -1;
      if (b.placement) return 1;
      return b.progress - a.progress || b.netWpm - a.netWpm;
    });
  }, [activeRoom]);

  const evaluated = useMemo(
    () => (activeRoom ? evaluateTypedText(activeRoom.passageText, typedText) : null),
    [activeRoom, typedText]
  );

  const handleCopyCode = async () => {
    if (!activeRoom) return;
    try {
      await navigator.clipboard.writeText(activeRoom.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="violet">
              <Swords className="h-3 w-3" />
              Multiplayer Arena
            </Badge>
            <Badge variant={backendMode === 'supabase' ? 'green' : 'amber'}>
              {backendMode === 'supabase' ? 'Supabase Realtime Ready' : 'Local Simulation Mode'}
            </Badge>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Head-to-Head Typing Races</h1>
          <p className="text-sm text-slate-400 mt-1">
            {backendMode === 'supabase'
              ? 'Create or join live rooms synced in real time across players worldwide.'
              : 'Cloud credentials are not configured, so you can test the full race flow against clearly labeled local bots.'}
          </p>
        </div>

        {activeRoom && (
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              resetRaceState();
              setActiveRoom(null);
            }}
          >
            <LogOut className="h-3.5 w-3.5" />
            Leave Room
          </Button>
        )}
      </div>

      {!activeRoom ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Create Room */}
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Plus className="h-5 w-5 text-violet-400" />
              Create Race Room
            </h2>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Room Name</label>
              <input
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                maxLength={50}
                className="w-full rounded-xl border border-violet-500/25 bg-[#0b0b14] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-400"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Passage Difficulty</label>
              <div className="grid grid-cols-3 gap-2">
                {(['easy', 'medium', 'hard'] as DifficultyLevel[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={cn(
                      'rounded-lg py-2 text-xs font-medium capitalize border transition cursor-pointer',
                      difficulty === d
                        ? 'border-violet-400 bg-violet-500/20 text-white'
                        : 'border-white/10 text-slate-400 hover:text-white'
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {backendMode === 'supabase' ? (
              <Button className="w-full" onClick={() => void handleCreateCloudRoom()}>
                Create Live Room
              </Button>
            ) : null}

            <Button
              variant={backendMode === 'supabase' ? 'secondary' : 'primary'}
              className="w-full"
              onClick={startLocalSimulationRoom}
            >
              <Bot className="h-4 w-4" />
              Start Local Bot Simulation
            </Button>
          </Card>

          {/* Join by Code + Public Lobby */}
          <Card className="lg:col-span-2 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-400" />
                Join Existing Room
              </h2>
              {backendMode === 'supabase' && (
                <Button size="sm" variant="ghost" onClick={() => void fetchCloudRooms()}>
                  <RefreshCw className={cn('h-3.5 w-3.5', loadingRooms && 'animate-spin')} />
                  Refresh
                </Button>
              )}
            </div>

            <div className="flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="ENTER 6-CHAR CODE"
                className="flex-1 rounded-xl border border-violet-500/25 bg-[#0b0b14] px-3.5 py-2.5 font-mono text-sm uppercase tracking-widest text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400"
              />
              <Button
                variant="secondary"
                disabled={backendMode !== 'supabase'}
                onClick={() => void handleJoinCloudRoom(joinCode)}
              >
                Join
              </Button>
            </div>

            {backendMode === 'local' ? (
              <EmptyState
                icon={<Bot className="h-5 w-5" />}
                title="Local Simulation Ready"
                description="Supabase Realtime credentials are missing, so live multi-user rooms are paused. Click 'Start Local Bot Simulation' to race against clearly labeled simulated bots right now."
              />
            ) : rooms.length === 0 ? (
              <EmptyState
                icon={<Swords className="h-5 w-5" />}
                title="No open public rooms right now"
                description="Create a room and share the 6-character code with friends to start a live race!"
              />
            ) : (
              <div className="space-y-2.5">
                {rooms.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#0b0b14] px-4 py-3"
                  >
                    <div>
                      <p className="font-semibold text-white">{r.name}</p>
                      <p className="text-xs text-slate-400 font-mono">
                        Code: {r.code} • {r.difficulty} • {r.participants.length}/{r.maxPlayers} racers
                      </p>
                    </div>
                    <Button size="sm" onClick={() => void handleJoinCloudRoom(r.code)}>
                      Join Race
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Room Header */}
          <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-violet-500/30">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h2 className="text-xl font-bold text-white">{activeRoom.name}</h2>
                <Badge variant={activeRoom.status === 'racing' ? 'green' : activeRoom.status === 'finished' ? 'amber' : 'violet'}>
                  {activeRoom.status.toUpperCase()}
                </Badge>
                {activeRoom.isLocalSimulation && (
                  <Badge variant="amber">Simulated Bots</Badge>
                )}
              </div>
              <p className="text-xs text-slate-400 font-mono">
                Difficulty: {activeRoom.difficulty} • {activeRoom.participants.length} participants
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className="flex items-center gap-2 rounded-xl border border-violet-500/30 bg-[#0b0b14] px-3.5 py-2 font-mono text-sm font-bold text-violet-300 hover:border-violet-400 cursor-pointer"
              >
                {activeRoom.code}
                {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              {activeRoom.status === 'lobby' && (
                <Button onClick={() => void handleReadyToggle()}>
                  Ready to Race
                </Button>
              )}
              {activeRoom.status === 'finished' && (
                <Button onClick={() => {
                  resetRaceState();
                  if (activeRoom.isLocalSimulation) startLocalSimulationRoom();
                }}>
                  Race Again
                </Button>
              )}
            </div>
          </Card>

          {/* Live Race Tracks */}
          <Card className="p-5 space-y-4">
            <h3 className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Live Standings</h3>
            {standings.map((p, idx) => (
              <div key={p.userId} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-slate-400 w-5">
                      {p.placement === 1 || (activeRoom.status === 'finished' && idx === 0) ? (
                        <Crown className="h-4 w-4 text-amber-300" />
                      ) : (
                        `#${p.placement ?? idx + 1}`
                      )}
                    </span>
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-bold text-white"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {getInitials(p.displayName)}
                    </span>
                    <span className="font-semibold text-white">
                      {p.displayName}
                      {p.userId === profile.id && <span className="ml-1.5 text-violet-400">(You)</span>}
                    </span>
                    {activeRoom.status === 'lobby' && (
                      <Badge variant={p.isReady ? 'green' : 'neutral'}>
                        {p.isReady ? 'Ready' : 'Waiting'}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 font-mono text-slate-300">
                    <span className="text-violet-300 font-semibold">{p.netWpm} WPM</span>
                    <span>{p.accuracy}%</span>
                    <span className="w-11 text-right">{Math.round(p.progress)}%</span>
                  </div>
                </div>
                <ProgressBar
                  value={p.progress}
                  max={100}
                  colorClass={
                    p.userId === profile.id
                      ? 'from-violet-500 via-purple-500 to-blue-400'
                      : 'from-slate-500 to-blue-500'
                  }
                />
              </div>
            ))}
          </Card>

          {/* Race Typing Area */}
          <Card
            className="relative p-6 sm:p-8 cursor-text border-violet-500/25 min-h-[180px]"
            onClick={() => inputRef.current?.focus()}
          >
            {countdown !== null && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center rounded-2xl bg-[#06060b]/80 backdrop-blur-sm">
                <p className="text-xs uppercase tracking-widest text-violet-300 mb-2">Get Ready</p>
                <span className="text-7xl font-extrabold font-mono text-gradient-purple">{countdown}</span>
              </div>
            )}

            {activeRoom.status === 'lobby' && (
              <p className="text-center text-sm text-slate-400 py-8">
                Click <strong className="text-white">Ready to Race</strong> when you are set. The shared passage appears once countdown starts.
              </p>
            )}

            {(activeRoom.status === 'racing' || activeRoom.status === 'countdown' || activeRoom.status === 'finished') && (
              <>
                <textarea
                  ref={inputRef}
                  aria-label="Race typing input"
                  value={typedText}
                  onChange={(e) => void handleRaceChange(e)}
                  onKeyDown={(e) => void handleRaceKeyDown(e)}
                  inputMode="text"
                  enterKeyHint="done"
                  autoCapitalize="none"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  data-gramm="false"
                  disabled={activeRoom.status !== 'racing' || finished}
                  className="absolute inset-0 z-[5] h-full w-full opacity-0 text-[16px] cursor-text resize-none"
                />
                <div className="font-mono text-xl leading-[1.7] select-none pointer-events-none">
                  {activeRoom.passageText.split('').map((char, idx) => {
                    const st = evaluated?.statuses[idx] ?? 'untyped';
                    return (
                      <span
                        key={idx}
                        className={cn(
                          st === 'correct' && 'text-slate-100',
                          st === 'incorrect' && 'bg-rose-500/25 text-rose-300 underline',
                          st === 'current' && 'relative text-violet-200',
                          st === 'untyped' && 'text-slate-500'
                        )}
                      >
                        {st === 'current' && (
                          <span className="caret-blink absolute -left-[1px] top-[12%] h-[76%] w-[2.5px] rounded-full bg-violet-400" />
                        )}
                        {char}
                      </span>
                    );
                  })}
                </div>
              </>
            )}
          </Card>

          {/* Winner Banner */}
          {activeRoom.status === 'finished' && standings[0] && (
            <Card className="p-6 border-amber-400/40 bg-gradient-to-r from-amber-500/10 via-violet-500/10 to-blue-500/10 text-center">
              <Crown className="h-8 w-8 text-amber-300 mx-auto mb-2" />
              <h3 className="text-2xl font-bold text-white">
                Winner: {standings[0].displayName}
              </h3>
              <p className="text-sm text-slate-300 mt-1 font-mono">
                {standings[0].netWpm} Net WPM • {standings[0].accuracy}% Accuracy
              </p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
