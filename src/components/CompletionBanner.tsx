import { useMemo } from 'react';
import { ArrowRight, Brain, RotateCcw } from 'lucide-react';

const MONKE_QUIPS = [
  'banana earned',
  'monke approve',
  'neuron activation',
  'ooh ooh aah aah',
  'return to go monke',
  'certified go ape',
];

interface CompletionBannerProps {
  wpm: number;
  accuracy: number;
  mode: 'practice' | 'test';
  hintsUsed: number;
  isLastInGroove: boolean;
  onNext: () => void;
  onRestart: () => void;
  onStartTest: () => void;
}

export function CompletionBanner({
  wpm,
  accuracy,
  mode,
  hintsUsed,
  isLastInGroove,
  onNext,
  onRestart,
  onStartTest,
}: CompletionBannerProps) {
  const quip = useMemo(
    () => MONKE_QUIPS[Math.floor(Math.random() * MONKE_QUIPS.length)],
    []
  );

  return (
    <div className="w-full max-w-[740px] mx-auto px-6 mt-7 flex flex-wrap items-center justify-between gap-4 animate-popover">
      <div className="flex items-center gap-3 font-mono text-[13px] text-[var(--text-muted)]">
        <span aria-hidden="true" className="text-[14px] leading-none">
          🍌
        </span>
        <span className="text-[var(--text)]">{wpm} wpm</span>
        <span className="text-[var(--text-dim)]">·</span>
        <span className="text-[var(--text)]">{accuracy}% acc</span>
        <span className="text-[var(--text-dim)]">·</span>
        <span className="text-[var(--accent)]">
          {mode === 'test'
            ? `big brain monke (${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'})`
            : quip}
        </span>
      </div>

      <div className="flex items-center gap-2">
        {mode === 'practice' && (
          <button
            type="button"
            onClick={onStartTest}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[12.5px] font-mono text-[var(--accent)] hover:bg-[var(--accent)]/20 transition-colors"
          >
            <Brain size={13} />
            <span>test from memory</span>
          </button>
        )}

        <button
          type="button"
          onClick={onRestart}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] text-[12.5px] font-mono text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
        >
          <RotateCcw size={13} />
          <span>replay</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-[12.5px] font-mono text-[var(--text)] hover:border-[var(--accent)]/40 transition-colors"
        >
          <span>{isLastInGroove ? 'next groove' : 'enter for next'}</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
}
