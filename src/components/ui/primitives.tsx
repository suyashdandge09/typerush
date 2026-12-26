'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

// ---------------------- BUTTON ----------------------
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  const variants = {
    primary: 'btn-primary-gradient text-white font-semibold tracking-[-0.01em]',
    secondary:
      'bg-[#13131d] text-zinc-100 border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-white/20 hover:bg-[#191926]',
    outline:
      'bg-transparent text-zinc-200 border border-white/12 hover:border-violet-400/45 hover:text-white hover:bg-violet-500/8',
    ghost: 'bg-transparent text-zinc-400 hover:text-white hover:bg-white/[0.06]',
    danger:
      'bg-rose-500/12 text-rose-300 border border-rose-500/25 hover:bg-rose-500/20 hover:text-rose-200',
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
    md: 'h-10 px-4 text-sm rounded-xl gap-2',
    lg: 'h-12 px-6 text-base rounded-xl gap-2.5',
    icon: 'h-9 w-9 rounded-lg justify-center',
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#06060b] disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] cursor-pointer',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

// ---------------------- CARD ----------------------
export function Card({
  className,
  hover = false,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { hover?: boolean }) {
  return (
    <div
      className={cn(
        'glass-card rounded-2xl p-5',
        hover && 'glass-card-hover',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// ---------------------- BADGE ----------------------
export function Badge({
  children,
  variant = 'violet',
  className,
}: {
  children: React.ReactNode;
  variant?: 'violet' | 'blue' | 'green' | 'amber' | 'rose' | 'neutral';
  className?: string;
}) {
  const styles = {
    violet: 'bg-violet-500/12 text-violet-200 border-violet-400/25',
    blue: 'bg-blue-500/12 text-blue-200 border-blue-400/25',
    green: 'bg-emerald-500/12 text-emerald-200 border-emerald-400/25',
    amber: 'bg-amber-500/12 text-amber-200 border-amber-400/25',
    rose: 'bg-rose-500/12 text-rose-200 border-rose-400/25',
    neutral: 'bg-white/[0.05] text-zinc-300 border-white/10',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium tracking-wide border',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

// ---------------------- PROGRESS BAR ----------------------
export function ProgressBar({
  value,
  max = 100,
  colorClass = 'from-violet-500 via-purple-500 to-blue-500',
  className,
  showLabel = false,
}: {
  value: number;
  max?: number;
  colorClass?: string;
  className?: string;
  showLabel?: boolean;
}) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={cn('w-full', className)}>
      <div className="h-2 w-full rounded-full bg-slate-800/80 overflow-hidden border border-white/5">
        <div
          className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-300', colorClass)}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <div className="mt-1 flex justify-between text-[11px] text-slate-400">
          <span>{Math.round(value)} / {max}</span>
          <span>{Math.round(pct)}%</span>
        </div>
      )}
    </div>
  );
}

// ---------------------- MODAL ----------------------
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            className={cn(
              'relative z-10 w-full rounded-2xl border border-violet-500/25 bg-[#0f0f1b] p-6 shadow-2xl',
              maxWidth
            )}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="text-lg font-semibold text-white">{title}</h3>
                {description && <p className="text-sm text-slate-400 mt-0.5">{description}</p>}
              </div>
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// ---------------------- DROPDOWN ----------------------
export function Dropdown<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label?: string;
  value: T;
  options: Array<{ value: T; label: string; description?: string }>;
  onChange: (value: T) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const current = options.find((o) => o.value === value);

  return (
    <div ref={ref} className={cn('relative inline-block text-left', className)}>
      {label && <span className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">{label}</span>}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-between gap-2 rounded-xl border border-violet-500/20 bg-[#12121f] px-3.5 py-2 text-sm text-slate-100 hover:border-violet-400/45 transition min-w-[140px] cursor-pointer"
      >
        <span>{current?.label ?? value}</span>
        <ChevronDown className={cn('h-4 w-4 text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 mt-2 w-56 z-40 rounded-xl border border-violet-500/25 bg-[#12121f] p-1.5 shadow-2xl"
          >
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  'w-full text-left rounded-lg px-3 py-2 text-sm transition cursor-pointer',
                  opt.value === value
                    ? 'bg-violet-500/20 text-white font-medium'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                )}
              >
                <div>{opt.label}</div>
                {opt.description && <div className="text-[11px] text-slate-400 mt-0.5">{opt.description}</div>}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------- TOOLTIP ----------------------
export function Tooltip({ text, children }: { text: string; children?: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children ?? <Info className="h-3.5 w-3.5 text-slate-400 hover:text-violet-300 transition cursor-help" />}
      <AnimatePresence>
        {visible && (
          <motion.span
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-56 rounded-lg border border-violet-500/30 bg-[#141426] px-2.5 py-1.5 text-[11px] text-slate-200 shadow-xl text-center leading-relaxed"
          >
            {text}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

// ---------------------- EMPTY STATE ----------------------
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-violet-500/20 bg-[#0d0d16]/70">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 border border-violet-500/25">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// ---------------------- SKELETON ----------------------
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-slate-800/70', className)} />;
}

// ---------------------- STAT TILE ----------------------
export function StatTile({
  label,
  value,
  sublabel,
  accent = 'text-white',
  icon,
  tooltip,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  accent?: string;
  icon?: React.ReactNode;
  tooltip?: string;
}) {
  return (
    <Card className="p-4 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
          {label}
          {tooltip && <Tooltip text={tooltip} />}
        </span>
        {icon && <span className="text-violet-400">{icon}</span>}
      </div>
      <div className={cn('text-2xl sm:text-3xl font-bold font-mono tracking-tight', accent)}>
        {value}
      </div>
      {sublabel && <div className="text-xs text-slate-400">{sublabel}</div>}
    </Card>
  );
}
