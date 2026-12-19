import { Check, Copy, Eye, EyeOff, ExternalLink, Github, HelpCircle, Lightbulb, Palette, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import type { CuriosityNote, ThemeId } from '../types';

const THEME_LABELS: Record<ThemeId, string> = {
  'tokyo-night': 'Tokyo Night',
  catppuccin: 'Catppuccin',
  gruvbox: 'Gruvbox',
};

interface BottomBarProps {
  wpm: number;
  accuracy: number;
  hasStarted: boolean;
  mode: 'practice' | 'test';
  hintsUsed: number;
  isPeeking: boolean;
  sourceSlug: string;
  curiosityNotes: CuriosityNote[];
  activeCuriosityId: string | null;
  soundEnabled: boolean;
  theme: ThemeId;
  isTypingActive: boolean;
  onSelectCuriosity: (noteId: string) => void;
  onHintToken: () => void;
  onHintLine: () => void;
  onTogglePeek: () => void;
  onToggleSound: () => void;
  onCycleTheme: () => void;
  onRestart: () => void;
  onCopy: () => void;
  onOpenGuide: () => void;
}

export function BottomBar({
  wpm,
  accuracy,
  hasStarted,
  mode,
  hintsUsed,
  isPeeking,
  sourceSlug,
  curiosityNotes,
  activeCuriosityId,
  soundEnabled,
  theme,
  isTypingActive,
  onSelectCuriosity,
  onHintToken,
  onHintLine,
  onTogglePeek,
  onToggleSound,
  onCycleTheme,
  onRestart,
  onCopy,
  onOpenGuide,
}: BottomBarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyClick = () => {
    onCopy();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };
  return (
    <footer
      className={`w-full max-w-[920px] mx-auto px-6 pb-6 pt-3 flex flex-col gap-3 transition-opacity duration-300 select-none ${
        isTypingActive ? 'opacity-40' : 'opacity-100'
      }`}
    >
      {/* Main row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Muted WPM · Accuracy + Curiosity pills */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="font-mono text-[13px] text-[var(--text-muted)] tabular-nums">
            {hasStarted ? (
              <>
                <span className="text-[var(--text)]">{wpm}</span> wpm
                <span className="mx-2 text-[var(--text-dim)]">·</span>
                <span className="text-[var(--text)]">{accuracy}%</span>
              </>
            ) : (
              <span className="text-[var(--text-dim)]">press keys, become monke</span>
            )}
          </div>

          {mode === 'test' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onHintToken}
                className="px-2.5 py-1 rounded-full text-[12px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--accent)]/40 transition-colors flex items-center gap-1.5"
                title="Peel one word hint"
              >
                <Lightbulb size={12} className="text-[var(--accent)]" />
                <span>Hint word</span>
              </button>
              <button
                type="button"
                onClick={onHintLine}
                className="px-2.5 py-1 rounded-full text-[12px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--accent)]/40 transition-colors"
                title="Peel the whole line"
              >
                Hint line
              </button>
              <button
                type="button"
                onClick={onTogglePeek}
                className={`px-2.5 py-1 rounded-full text-[12px] border transition-colors flex items-center gap-1.5 ${
                  isPeeking
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]/50 text-[var(--accent)]'
                    : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
                title="Peek at the whole banana"
              >
                {isPeeking ? <EyeOff size={12} /> : <Eye size={12} />}
                <span>{isPeeking ? 'Hide' : 'Peek'}</span>
              </button>
              {hintsUsed > 0 && (
                <span className="font-mono text-[11px] text-[var(--text-dim)] pl-1">
                  {hintsUsed} {hintsUsed === 1 ? 'hint' : 'hints'}
                </span>
              )}
            </div>
          )}

          {curiosityNotes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {curiosityNotes.map((note) => {
                const isOpen = activeCuriosityId === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => onSelectCuriosity(note.id)}
                    className={`px-2.5 py-1 rounded-full text-[12px] border transition-colors flex items-center gap-1.5 ${
                      isOpen
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)]/50 text-[var(--accent)]'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--accent)]/30'
                    }`}
                    title="Open curiosity note (?)"
                  >
                    <span className="font-mono text-[11px] opacity-80">?</span>
                    <span>{note.title}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Restart, Sound, Theme, Guide */}
        <div className="flex items-center gap-1.5" data-tour="bottom-tools">
          <button
            type="button"
            onClick={handleCopyClick}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] border transition-colors ${
              copied
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]/30 text-[var(--accent)]'
                : 'border-transparent text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-[var(--surface)]'
            }`}
            title="Copy runnable Go code for Go Playground"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
            title="Restart snippet (Tab + Enter)"
          >
            <RotateCcw size={13} />
            <span className="hidden sm:inline font-mono text-[11px]">tab+enter</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] border transition-colors ${
              soundEnabled
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]/30 text-[var(--accent)]'
                : 'border-transparent text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-[var(--surface)]'
            }`}
            title="Toggle synthesized mechanical key click"
          >
            {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
            <span className="hidden sm:inline">Sound</span>
          </button>

          <button
            type="button"
            onClick={onCycleTheme}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
            title="Switch color theme"
          >
            <Palette size={13} />
            <span>{THEME_LABELS[theme]}</span>
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
            title="Open onboarding guide"
          >
            <HelpCircle size={13} />
            <span className="hidden sm:inline">Guide</span>
          </button>
        </div>
      </div>

      {/* Attribution row (CC BY 3.0) */}
      <div className="flex items-center justify-between text-[11.5px] font-mono text-[var(--text-dim)]">
        <a
          href={`https://gobyexample.com/${sourceSlug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-[var(--text-muted)] transition-colors"
        >
          <span>source: gobyexample.com/{sourceSlug}</span>
          <ExternalLink size={11} />
        </a>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline opacity-75">esc packs · ? curiosity · cc by 3.0</span>
          <a
            href="https://github.com/sanjaymaniam/codemonke"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[var(--text-muted)] transition-colors"
            title="View source code on GitHub"
          >
            <Github size={12} />
            <span>source code</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
