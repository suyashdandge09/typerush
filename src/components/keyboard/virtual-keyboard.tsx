'use client';

import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';

interface KeyDef {
  label: string;
  code: string;
  shiftLabel?: string;
  width?: string;
  isModifier?: boolean;
}

const KEY_ROWS: KeyDef[][] = [
  [
    { label: '`', shiftLabel: '~', code: 'Backquote' },
    { label: '1', shiftLabel: '!', code: 'Digit1' },
    { label: '2', shiftLabel: '@', code: 'Digit2' },
    { label: '3', shiftLabel: '#', code: 'Digit3' },
    { label: '4', shiftLabel: '$', code: 'Digit4' },
    { label: '5', shiftLabel: '%', code: 'Digit5' },
    { label: '6', shiftLabel: '^', code: 'Digit6' },
    { label: '7', shiftLabel: '&', code: 'Digit7' },
    { label: '8', shiftLabel: '*', code: 'Digit8' },
    { label: '9', shiftLabel: '(', code: 'Digit9' },
    { label: '0', shiftLabel: ')', code: 'Digit0' },
    { label: '-', shiftLabel: '_', code: 'Minus' },
    { label: '=', shiftLabel: '+', code: 'Equal' },
    { label: '⌫', code: 'Backspace', width: 'flex-[1.75]', isModifier: true },
  ],
  [
    { label: 'Tab', code: 'Tab', width: 'flex-[1.45]', isModifier: true },
    { label: 'q', code: 'KeyQ' },
    { label: 'w', code: 'KeyW' },
    { label: 'e', code: 'KeyE' },
    { label: 'r', code: 'KeyR' },
    { label: 't', code: 'KeyT' },
    { label: 'y', code: 'KeyY' },
    { label: 'u', code: 'KeyU' },
    { label: 'i', code: 'KeyI' },
    { label: 'o', code: 'KeyO' },
    { label: 'p', code: 'KeyP' },
    { label: '[', shiftLabel: '{', code: 'BracketLeft' },
    { label: ']', shiftLabel: '}', code: 'BracketRight' },
    { label: '\\', shiftLabel: '|', code: 'Backslash', width: 'flex-[1.3]' },
  ],
  [
    { label: 'Caps', code: 'CapsLock', width: 'flex-[1.75]', isModifier: true },
    { label: 'a', code: 'KeyA' },
    { label: 's', code: 'KeyS' },
    { label: 'd', code: 'KeyD' },
    { label: 'f', code: 'KeyF' },
    { label: 'g', code: 'KeyG' },
    { label: 'h', code: 'KeyH' },
    { label: 'j', code: 'KeyJ' },
    { label: 'k', code: 'KeyK' },
    { label: 'l', code: 'KeyL' },
    { label: ';', shiftLabel: ':', code: 'Semicolon' },
    { label: "'", shiftLabel: '"', code: 'Quote' },
    { label: 'Enter', code: 'Enter', width: 'flex-[2]', isModifier: true },
  ],
  [
    { label: 'Shift', code: 'ShiftLeft', width: 'flex-[2.25]', isModifier: true },
    { label: 'z', code: 'KeyZ' },
    { label: 'x', code: 'KeyX' },
    { label: 'c', code: 'KeyC' },
    { label: 'v', code: 'KeyV' },
    { label: 'b', code: 'KeyB' },
    { label: 'n', code: 'KeyN' },
    { label: 'm', code: 'KeyM' },
    { label: ',', shiftLabel: '<', code: 'Comma' },
    { label: '.', shiftLabel: '>', code: 'Period' },
    { label: '/', shiftLabel: '?', code: 'Slash' },
    { label: 'Shift', code: 'ShiftRight', width: 'flex-[2.25]', isModifier: true },
  ],
  [
    { label: 'Ctrl', code: 'ControlLeft', width: 'flex-[1.4]', isModifier: true },
    { label: 'Alt', code: 'AltLeft', width: 'flex-[1.2]', isModifier: true },
    { label: 'Space', code: 'Space', width: 'flex-[6.2]' },
    { label: 'Alt', code: 'AltRight', width: 'flex-[1.2]', isModifier: true },
    { label: 'Ctrl', code: 'ControlRight', width: 'flex-[1.4]', isModifier: true },
  ],
];

const SHIFT_CHARS = new Set('~!@#$%^&*()_+{}|:"<>?'.split(''));

function needsShift(char: string | null | undefined): boolean {
  if (!char) return false;
  if (SHIFT_CHARS.has(char)) return true;
  return /^[A-Z]$/.test(char);
}

function charMatchesKey(char: string | null | undefined, def: KeyDef): boolean {
  if (!char) return false;
  if (char === ' ' && def.code === 'Space') return true;
  if (char === '\n' && def.code === 'Enter') return true;
  if (def.label.toLowerCase() === char.toLowerCase()) return true;
  if (def.shiftLabel && def.shiftLabel === char) return true;
  return false;
}

export interface VirtualKeyboardProps {
  targetChar?: string | null;
  lastKey?: { key: string; code?: string; status: 'correct' | 'error' } | null;
  pressedCodes?: Set<string>;
  activeModifiers?: { shift?: boolean; ctrl?: boolean; alt?: boolean };
  compact?: boolean;
  onKeyPress?: (key: string, code: string) => void;
}

export function VirtualKeyboard({
  targetChar,
  lastKey,
  pressedCodes,
  activeModifiers,
  compact = false,
  onKeyPress,
}: VirtualKeyboardProps) {
  const targetNeedsShift = useMemo(() => needsShift(targetChar), [targetChar]);
  const [touchShift, setTouchShift] = React.useState(false);
  const showShiftActive = Boolean(activeModifiers?.shift || touchShift);

  const handleVirtualPress = (e: React.PointerEvent<HTMLButtonElement>, keyDef: KeyDef) => {
    if (!onKeyPress) return;
    e.preventDefault();
    if (keyDef.code.startsWith('Shift')) {
      setTouchShift((prev) => !prev);
      return;
    }
    if (keyDef.code === 'Backspace') {
      onKeyPress('Backspace', 'Backspace');
      return;
    }
    if (keyDef.code === 'Space') {
      onKeyPress(' ', 'Space');
      return;
    }
    if (keyDef.code === 'Enter') {
      onKeyPress('\n', 'Enter');
      return;
    }
    if (keyDef.isModifier) return;
    const output = showShiftActive
      ? keyDef.shiftLabel ?? keyDef.label.toUpperCase()
      : keyDef.label;
    onKeyPress(output, keyDef.code);
    if (touchShift) setTouchShift(false);
  };

  return (
    <div
      aria-label="Interactive QWERTY keyboard"
      className={cn(
        'w-full max-w-4xl mx-auto select-none rounded-2xl border border-violet-500/15 bg-[#0b0b14]/90 p-1.5 sm:p-3 shadow-inner overflow-x-auto touch-manipulation',
        compact && 'p-1.5 sm:p-2'
      )}
    >
      <div className="flex flex-col gap-1 sm:gap-2 min-w-[300px]">
        {KEY_ROWS.map((row, rowIdx) => (
          <div key={rowIdx} className="flex gap-[3px] sm:gap-1.5 w-full">
            {row.map((keyDef) => {
              const isTarget =
                charMatchesKey(targetChar, keyDef) ||
                (targetNeedsShift && keyDef.code === 'ShiftLeft');

              const isPressed = Boolean(
                pressedCodes?.has(keyDef.code) ||
                  (keyDef.code.startsWith('Shift') && showShiftActive) ||
                  (keyDef.code.startsWith('Control') && activeModifiers?.ctrl) ||
                  (keyDef.code.startsWith('Alt') && activeModifiers?.alt)
              );

              const isLastMatch = Boolean(
                lastKey &&
                  (lastKey.code === keyDef.code ||
                    (!lastKey.code && charMatchesKey(lastKey.key, keyDef)))
              );

              const lastError = isLastMatch && lastKey?.status === 'error';
              const lastCorrect = isLastMatch && lastKey?.status === 'correct';
              const isHomeRowAnchor = keyDef.code === 'KeyF' || keyDef.code === 'KeyJ';

              return (
                <button
                  type="button"
                  key={keyDef.code}
                  tabIndex={-1}
                  aria-label={keyDef.label === 'Space' ? 'Space' : keyDef.label}
                  onPointerDown={(e) => handleVirtualPress(e, keyDef)}
                  className={cn(
                    'relative flex flex-col items-center justify-center rounded-md sm:rounded-lg border font-mono transition-all duration-100 min-w-0 px-0.5',
                    keyDef.width ?? 'flex-1',
                    compact ? 'h-8 text-[9px] sm:text-xs' : 'h-9 sm:h-11 text-[10px] sm:text-sm',
                    'bg-[#131322] border-white/[0.08] text-slate-300',
                    keyDef.isModifier && 'bg-[#0f0f1c] text-slate-400 text-[8px] sm:text-[11px]',
                    onKeyPress && 'active:scale-95 active:bg-violet-500/35 cursor-pointer',
                    !onKeyPress && 'cursor-default',
                    isTarget &&
                      'border-violet-400/85 bg-violet-500/20 text-white shadow-[0_0_16px_-4px_rgba(139,92,246,0.75)]',
                    lastCorrect &&
                      'border-emerald-400/80 bg-emerald-500/25 text-emerald-100 scale-[0.95]',
                    lastError &&
                      'border-rose-400/90 bg-rose-500/30 text-rose-100 scale-[0.95]',
                    isPressed && !lastError && !lastCorrect &&
                      'bg-violet-500/30 border-violet-300/70 text-white translate-y-[1px] scale-[0.96]'
                  )}
                >
                  {keyDef.shiftLabel && (
                    <span className="hidden sm:block text-[9px] leading-none text-slate-500 mb-0.5">
                      {keyDef.shiftLabel}
                    </span>
                  )}
                  <span className={cn('leading-none truncate max-w-full', !keyDef.isModifier && 'uppercase')}>
                    {keyDef.label === 'Space'
                      ? 'SPACE'
                      : keyDef.code === 'ShiftLeft' || keyDef.code === 'ShiftRight'
                      ? '⇧'
                      : keyDef.label}
                  </span>
                  {isHomeRowAnchor && (
                    <span className="absolute bottom-1 h-[2px] w-2.5 rounded-full bg-violet-400/70" />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
