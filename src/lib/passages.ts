import type { DifficultyLevel, GameModeId } from '@/types';

const EASY_WORDS = [
  'the', 'and', 'for', 'that', 'with', 'from', 'time', 'speed', 'fast', 'flow',
  'code', 'type', 'play', 'game', 'word', 'line', 'move', 'focus', 'skill', 'focus',
  'light', 'night', 'star', 'mind', 'hand', 'keys', 'pulse', 'spark', 'clear', 'smart',
  'shift', 'space', 'track', 'score', 'rank', 'team', 'race', 'goal', 'best', 'jump',
  'next', 'back', 'open', 'turn', 'work', 'plan', 'build', 'learn', 'power', 'sharp',
  'quick', 'clean', 'calm', 'bold', 'pure', 'real', 'true', 'wave', 'glow', 'beat',
  'core', 'grid', 'dash', 'rush', 'peak', 'edge', 'zone', 'link', 'path', 'view',
  'mode', 'level', 'point', 'bonus', 'daily', 'win', 'top', 'run', 'set', 'make',
];

const MEDIUM_WORDS = [
  'velocity', 'precision', 'keyboard', 'rhythm', 'challenge', 'momentum', 'strategy', 'practice',
  'focusing', 'accuracy', 'spectrum', 'gradient', 'interface', 'lightning', 'constant', 'mastery',
  'consistent', 'endurance', 'sequence', 'reaction', 'dynamic', 'platform', 'terminal', 'analytics',
  'performance', 'protocol', 'benchmark', 'marathon', 'catalyst', 'frontier', 'electric', 'synapse',
  'horizon', 'elevate', 'velocity', 'reflexes', 'mechanics', 'calibrate', 'interval', 'progress',
  'structure', 'component', 'framework', 'architecture', 'optimize', 'telemetry', 'streaming', 'parallel',
  'execution', 'validation', 'security', 'database', 'realtime', 'network', 'endpoint', 'snapshot',
  'milestone', 'champion', 'dominant', 'breakthrough', 'discipline', 'dedication', 'potential', 'signature',
  'balance', 'control', 'harmony', 'cadence', 'pattern', 'insight', 'resolve', 'outcome',
];

const HARD_WORDS = [
  'synchronization', 'infrastructure', 'unquestionable', 'characteristic', 'cryptographic',
  'authentication', 'observability', 'deterministic', 'polymorphism', 'interoperability',
  'configuration', 'benchmarking', 'sustainability', 'vulnerability', 'reproducibility',
  'extraordinary', 'acceleration', 'consciousness', 'approximation', 'implementation',
  'transformation', 'concentration', 'magnificent', 'sophisticated', 'responsibility',
  'entrepreneurial', 'comprehensive', 'architectural', 'extraordinarily', 'microsecond',
  'asynchronous', 'encapsulation', 'multithreading', 'orchestration', 'idempotency',
  'serialization', 'memorization', 'perseverance', 'exhilarating', 'unpredictable',
];

const CODE_SNIPPETS = [
  `export async function fetchLeaderboard(period: string, limit = 50) {\n  const params = new URLSearchParams({ period, limit: String(limit) });\n  const res = await fetch(\`/api/leaderboard?\${params.toString()}\`);\n  if (!res.ok) throw new Error("Failed to load leaderboard");\n  return res.json();\n}`,
  `const calculateWpm = (chars: number, elapsedMs: number): number => {\n  if (elapsedMs <= 0) return 0;\n  const minutes = elapsedMs / 60000;\n  return Number(((chars / 5) / minutes).toFixed(2));\n};`,
  `interface RaceState {\n  roomId: string;\n  players: Array<{ id: string; progress: number; wpm: number }>;\n  status: "lobby" | "countdown" | "racing" | "finished";\n}\n\nexport function sortStandings(state: RaceState) {\n  return [...state.players].sort((a, b) => b.progress - a.progress || b.wpm - a.wpm);\n}`,
  `function debounce<T extends (...args: unknown[]) => void>(fn: T, delay: number) {\n  let timer: ReturnType<typeof setTimeout> | null = null;\n  return (...args: Parameters<T>) => {\n    if (timer) clearTimeout(timer);\n    timer = setTimeout(() => fn(...args), delay);\n  };\n}`,
];

export interface PassageItem {
  id: string;
  title: string;
  difficulty: DifficultyLevel;
  category: string;
  text: string;
}

export const CURATED_PASSAGES: PassageItem[] = [
  {
    id: 'para-flow-state',
    title: 'The Mechanics of Flow',
    difficulty: 'medium',
    category: 'Performance',
    text: 'True typing speed never comes from frantic motion. It emerges when your fingers anticipate whole syllables instead of hunting for isolated letters. Calm breathing, steady posture, and unwavering accuracy let your nervous system shift into effortless rhythm. Over time, speed stops feeling forced and starts feeling quiet, precise, and inevitable.',
  },
  {
    id: 'para-deep-space',
    title: 'Signal Across the Void',
    difficulty: 'medium',
    category: 'Science',
    text: 'Deep space telescopes do not capture fleeting moments the way a handheld camera does. Instead, they stare patiently into dark regions of the sky for hours, gathering stray photons that left distant galaxies billions of years ago. Every faint pixel on the final image is a tiny archive of ancient cosmic history waiting to be decoded.',
  },
  {
    id: 'para-craft-software',
    title: 'Engineering with Precision',
    difficulty: 'medium',
    category: 'Engineering',
    text: 'Great software feels invisible because hundreds of small details cooperate without friction. Inputs respond instantly, error states explain what went wrong clearly, and complex workflows stay calm under pressure. Speed is rarely a single clever trick; it is the habit of removing unnecessary latency from every single layer.',
  },
  {
    id: 'para-easy-morning',
    title: 'Morning Warmup',
    difficulty: 'easy',
    category: 'Warmup',
    text: 'Start every practice session with calm hands and clear eyes. Focus on pressing each key cleanly rather than racing too early. When your accuracy climbs above ninety eight percent, your pace will rise naturally with far less effort and much better control.',
  },
  {
    id: 'para-hard-systems',
    title: 'Distributed Reliability',
    difficulty: 'hard',
    category: 'Architecture',
    text: 'Designing resilient distributed systems requires acknowledging that transient failures are mathematically inevitable. Networks partition unexpectedly, clocks drift subtly between nodes, and concurrent writes collide during peak traffic. Through idempotent operations, cryptographic verification, and deterministic state transitions, robust platforms preserve integrity even under turbulent operating conditions.',
  },
  {
    id: 'para-accuracy-drill',
    title: 'Precision Calibration',
    difficulty: 'medium',
    category: 'Accuracy',
    text: 'Read two words ahead of your active cursor. When your eyes scout forward smoothly, your hands remain poised and balanced across the home row. Notice which key transitions cause hesitation, slow down by ten percent, and execute those exact combinations cleanly until friction disappears.',
  },
  {
    id: 'para-design-dark',
    title: 'Nocturnal Interfaces',
    difficulty: 'easy',
    category: 'Design',
    text: 'A strong dark interface relies on contrast, restraint, and thoughtful lighting. Deep charcoal surfaces reduce eye strain during long late night sessions, while crisp white text and subtle violet accents guide attention straight to the task that matters most.',
  },
  {
    id: 'code-leaderboard',
    title: 'Leaderboard Fetcher',
    difficulty: 'code',
    category: 'TypeScript',
    text: CODE_SNIPPETS[0],
  },
  {
    id: 'code-wpm',
    title: 'WPM Calculator',
    difficulty: 'code',
    category: 'TypeScript',
    text: CODE_SNIPPETS[1],
  },
  {
    id: 'code-race-state',
    title: 'Race Standings Sorter',
    difficulty: 'code',
    category: 'TypeScript',
    text: CODE_SNIPPETS[2],
  },
  {
    id: 'code-debounce',
    title: 'Generic Debounce Utility',
    difficulty: 'code',
    category: 'TypeScript',
    text: CODE_SNIPPETS[3],
  },
];

// Deterministic seeded PRNG (Mulberry32) so server & client can reproduce exact passages
function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function generateWordStream(options: {
  seed?: string;
  difficulty?: DifficultyLevel;
  wordCount?: number;
  includePunctuation?: boolean;
  includeNumbers?: boolean;
}): string {
  const {
    seed = String(Date.now()),
    difficulty = 'medium',
    wordCount = 75,
    includePunctuation = false,
    includeNumbers = false,
  } = options;

  const pool =
    difficulty === 'easy'
      ? EASY_WORDS
      : difficulty === 'hard'
      ? [...MEDIUM_WORDS, ...HARD_WORDS]
      : [...EASY_WORDS.slice(0, 35), ...MEDIUM_WORDS];

  const rand = mulberry32(hashSeed(seed));
  const punctuation = [',', '.', ',', '.', '!', '?'];
  const words: string[] = [];

  for (let i = 0; i < wordCount; i++) {
    let word = pool[Math.floor(rand() * pool.length)];

    if (includeNumbers && i > 0 && rand() < 0.1) {
      word = String(Math.floor(rand() * 990) + 10);
    }

    if (includePunctuation) {
      if (i === 0 || (i > 0 && /[.!?]$/.test(words[i - 1]))) {
        word = word.charAt(0).toUpperCase() + word.slice(1);
      }
      if (i < wordCount - 1 && rand() < 0.14) {
        word += punctuation[Math.floor(rand() * punctuation.length)];
      }
    }

    words.push(word);
  }

  return words.join(' ');
}

export function getPassageForMode(options: {
  mode: GameModeId;
  difficulty?: DifficultyLevel;
  durationSeconds?: number;
  includePunctuation?: boolean;
  includeNumbers?: boolean;
  seed?: string;
  passageId?: string;
}): PassageItem {
  const {
    mode,
    difficulty = 'medium',
    durationSeconds = 60,
    includePunctuation = false,
    includeNumbers = false,
    seed = `${mode}-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
    passageId,
  } = options;

  if (passageId) {
    const found = CURATED_PASSAGES.find((p) => p.id === passageId);
    if (found) return found;
  }

  if (mode === 'paragraph' || mode === 'accuracy' || difficulty === 'code') {
    const candidates =
      difficulty === 'code'
        ? CURATED_PASSAGES.filter((p) => p.difficulty === 'code')
        : CURATED_PASSAGES.filter((p) => p.difficulty !== 'code' && (mode !== 'paragraph' || p.category !== 'Accuracy'));
    const rand = mulberry32(hashSeed(seed));
    const chosen = candidates[Math.floor(rand() * candidates.length)] ?? CURATED_PASSAGES[0];
    return chosen;
  }

  const wordCount =
    mode === 'zen'
      ? 120
      : mode === 'survival'
      ? 140
      : mode === 'word-rush'
      ? 120
      : Math.max(45, Math.min(240, Math.round(durationSeconds * 2.5)));

  const text = generateWordStream({
    seed,
    difficulty,
    wordCount,
    includePunctuation,
    includeNumbers,
  });

  return {
    id: `stream:${difficulty}:${includePunctuation ? 'p' : ''}${includeNumbers ? 'n' : ''}:${wordCount}:${seed}`,
    title: `${mode.replace('-', ' ')} Stream`,
    difficulty,
    category: 'Stream',
    text,
  };
}

export function getWeakKeyDrill(weakKeys: string[], seed = String(Date.now())): string {
  const normalized = weakKeys.map((k) => k.toLowerCase()).filter((k) => /^[a-z]$/.test(k));
  if (normalized.length === 0) {
    return generateWordStream({ seed, difficulty: 'medium', wordCount: 40 });
  }
  const allWords = [...EASY_WORDS, ...MEDIUM_WORDS, ...HARD_WORDS];
  const matched = allWords.filter((w) => normalized.some((k) => w.includes(k)));
  const source = matched.length >= 8 ? matched : allWords;
  const rand = mulberry32(hashSeed(seed));
  const out: string[] = [];
  for (let i = 0; i < 45; i++) {
    out.push(source[Math.floor(rand() * source.length)]);
  }
  return out.join(' ');
}

export function getPassageById(id: string): PassageItem | null {
  const curated = CURATED_PASSAGES.find((p) => p.id === id);
  if (curated) return curated;

  if (id.startsWith('stream:')) {
    const parts = id.split(':');
    if (parts.length >= 5) {
      const difficulty = (parts[1] as DifficultyLevel) || 'medium';
      const flags = parts[2] || '';
      const wordCount = Math.max(20, Math.min(300, Number(parts[3]) || 75));
      const seed = parts.slice(4).join(':');
      return {
        id,
        title: 'Verified Stream',
        difficulty,
        category: 'Stream',
        text: generateWordStream({
          seed,
          difficulty,
          wordCount,
          includePunctuation: flags.includes('p'),
          includeNumbers: flags.includes('n'),
        }),
      };
    }
  }
  return null;
}

export const PRACTICE_DRILLS: Array<{
  id: string;
  title: string;
  subtitle: string;
  difficulty: DifficultyLevel;
  text: string;
}> = [
  {
    id: 'drill-home-row',
    title: 'Home Row Mastery',
    subtitle: 'Reinforce anchor placement and finger symmetry',
    difficulty: 'easy',
    text: 'asdf jkl; fjdk slaj glad half dash flash fall hall shall flask sad lad ask jagged flask dash glad half fall ask lad glass hall',
  },
  {
    id: 'drill-numbers',
    title: 'Numeric Sprint',
    subtitle: 'Top-row digits mixed with realistic units',
    difficulty: 'medium',
    text: 'version 2026 build 4815 released at 09:30 with 99.8% uptime across 128 nodes serving 45,200 requests per minute on port 3000.',
  },
  {
    id: 'drill-symbols',
    title: 'Brackets & Operators',
    subtitle: 'Essential symbols for developers and engineers',
    difficulty: 'code',
    text: 'const map = items.filter((x) => x.score >= 90).map(({ id, wpm }) => `${id}:${wpm}`); if (!map.length) return [];',
  },
  {
    id: 'drill-endurance',
    title: 'Sustained Rhythm',
    subtitle: 'Longer natural sentences to build typing stamina',
    difficulty: 'medium',
    text: 'Consistency separates dependable speed from occasional lucky bursts. When you finish a long passage with steady pacing between your first sentence and your final period, your hands learn how to carry momentum without tension. Breathe out slowly on the spacebar and let every word flow forward cleanly.',
  },
];
