import { useEffect, useRef, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import type { Groove, GrooveId } from '../types';

function BananaIcon({ ripe, started }: { ripe: boolean; started: boolean }) {
  // Ripe = fully yellow banana; started = unripe green; untouched = muted dim green-gray
  const bodyColor = ripe ? '#f7d046' : started ? '#739552' : '#58625c';
  const shadeColor = ripe ? '#e0ad1f' : started ? '#58753d' : '#464f4a';
  const tipColor = ripe ? '#5c3f14' : started ? '#40502f' : '#3a423e';

  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 transition-all duration-300 ${
        ripe ? 'drop-shadow-[0_0_5px_rgba(247,208,70,0.45)]' : started ? 'opacity-90' : 'opacity-55'
      }`}
    >
      {/* Banana body */}
      <path
        d="M6.2 19.2c4.4.9 9.5-.8 12.6-4.7 2.2-2.8 3-6.4 2.4-9.5-.1-.5-.7-.7-1.1-.4-.3.2-.4.5-.5.8-.6 2.8-1.9 5.5-4.1 7.6-2.4 2.3-5.6 3.5-8.9 3.6-.6 0-1.1.4-1.2 1-.1.8.2 1.5.8 1.6Z"
        fill={bodyColor}
      />
      {/* Subtle inner curve shadow */}
      <path
        d="M6.2 19.2c4.4.9 9.5-.8 12.6-4.7 1.3-1.6 2.1-3.5 2.4-5.5-.8 2.4-2.1 4.6-4 6.4-2.6 2.5-6.1 3.7-9.8 3.6-.4 0-.8.1-1.2.2Z"
        fill={shadeColor}
      />
      {/* Stem */}
      <path
        d="M20.3 5.2c.2-.9.1-1.7-.2-2.3-.2-.3-.6-.4-.9-.2-.2.2-.3.5-.2.8.2.5.2 1 .1 1.6l1.2.1Z"
        fill={tipColor}
      />
      {/* Bottom tip */}
      <circle cx="5.9" cy="18.3" r="0.9" fill={tipColor} />
    </svg>
  );
}

interface TopBarProps {
  grooves: Groove[];
  activeGroove: Groove;
  activeSnippetIndex: number;
  completedSnippetIds: Set<string>;
  hasProgress: boolean;
  mode: 'practice' | 'test';
  ghostFadeEnabled: boolean;
  strictMode: boolean;
  isTypingActive: boolean;
  isGrooveMenuOpen: boolean;
  onToggleGrooveMenu: () => void;
  onCloseGrooveMenu: () => void;
  onSelectGroove: (grooveId: GrooveId) => void;
  onSelectSnippet: (index: number) => void;
  onResetProgress: () => void;
  onChangeMode: (mode: 'practice' | 'test') => void;
  onToggleGhostFade: () => void;
  onToggleStrictMode: () => void;
}

export function TopBar({
  grooves,
  activeGroove,
  activeSnippetIndex,
  completedSnippetIds,
  hasProgress,
  mode,
  ghostFadeEnabled,
  strictMode,
  isTypingActive,
  isGrooveMenuOpen,
  onToggleGrooveMenu,
  onCloseGrooveMenu,
  onSelectGroove,
  onSelectSnippet,
  onResetProgress,
  onChangeMode,
  onToggleGhostFade,
  onToggleStrictMode,
}: TopBarProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    if (!isGrooveMenuOpen) {
      setConfirmingReset(false);
      return;
    }
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onCloseGrooveMenu();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseGrooveMenu();
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc, true);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc, true);
    };
  }, [isGrooveMenuOpen, onCloseGrooveMenu]);

  return (
    <header
      className={`w-full max-w-[920px] mx-auto px-6 pt-6 pb-2 flex items-center justify-between gap-4 transition-opacity duration-300 select-none ${
        isTypingActive ? 'opacity-40' : 'opacity-100'
      }`}
    >
      {/* Left: Brand mark + Groove Selector */}
      <div className="flex items-center gap-4 min-w-0">
        <span className="font-mono text-[15px] font-semibold tracking-tight text-[var(--text)] flex items-center gap-2 shrink-0">
          <span aria-hidden="true" className="text-[16px] leading-none">
            🐒
          </span>
          codemonke
        </span>

        <div className="relative" ref={menuRef} data-tour="groove-picker">
          <button
            type="button"
            onClick={onToggleGrooveMenu}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-elevated)] border border-[var(--border)] text-[13px] text-[var(--text)] transition-colors"
            title="Switch pack (Esc)"
          >
            <span className="truncate max-w-[190px]">{activeGroove.title}</span>
            <ChevronDown
              size={14}
              className={`text-[var(--text-muted)] transition-transform duration-150 ${
                isGrooveMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isGrooveMenuOpen && (
            <div className="absolute left-0 top-[calc(100%+8px)] w-[332px] rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-2xl p-1.5 z-50 animate-popover">
              <div className="px-2.5 py-1.5 text-[11px] uppercase tracking-wider text-[var(--text-dim)] font-medium">
                🍌 Go by Example · Monke Packs
              </div>
              <div className="max-h-[360px] overflow-y-auto space-y-0.5">
                {grooves.map((groove) => {
                  const isActive = groove.id === activeGroove.id;
                  const doneCount = groove.snippets.filter((s) =>
                    completedSnippetIds.has(s.id)
                  ).length;
                  const isComplete =
                    groove.snippets.length > 0 && doneCount === groove.snippets.length;
                  const hasStarted = doneCount > 0;
                  return (
                    <button
                      key={groove.id}
                      type="button"
                      onClick={() => {
                        onSelectGroove(groove.id);
                        onCloseGrooveMenu();
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors flex items-start gap-2.5 ${
                        isActive
                          ? 'bg-[var(--accent-soft)] text-[var(--text)]'
                          : 'hover:bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      <span
                        className="mt-0.5 shrink-0"
                        title={
                          isComplete
                            ? 'Ripe banana — pack complete!'
                            : hasStarted
                              ? 'Still ripening — keep typing'
                              : 'Unripe banana — not started'
                        }
                      >
                        <BananaIcon ripe={isComplete} started={hasStarted} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium flex items-center gap-1.5">
                          <span className="truncate">{groove.title}</span>
                          {isActive && (
                            <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--accent)]/15 text-[var(--accent)] px-1.5 py-0.5 font-mono text-[10px] leading-none font-normal">
                              <span aria-hidden="true" className="text-[10px] leading-none">
                                🐒
                              </span>
                              monke here
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--text-dim)] truncate mt-0.5">
                          {groove.subtitle}
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[11px] shrink-0 mt-0.5 ${
                          isComplete ? 'text-[#f7d046]' : 'text-[var(--text-dim)]'
                        }`}
                      >
                        {doneCount}/{groove.snippets.length}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-1.5 pt-1.5 border-t border-[var(--border)] px-1">
                {confirmingReset ? (
                  <div className="flex items-center justify-between gap-2 px-1.5 py-1">
                    <span className="text-[11px] font-mono text-[var(--error-text)]">
                      Reset all progress?
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setConfirmingReset(false)}
                        className="px-2 py-1 rounded-md text-[11px] font-mono text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onResetProgress();
                          setConfirmingReset(false);
                        }}
                        className="px-2 py-1 rounded-md text-[11px] font-mono bg-[var(--error-bg)] text-[var(--error-text)] hover:opacity-90 transition-opacity"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!hasProgress}
                    onClick={() => setConfirmingReset(true)}
                    className={`w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-mono transition-colors ${
                      hasProgress
                        ? 'text-[var(--text-dim)] hover:text-[var(--error-text)] hover:bg-[var(--error-bg)]/60'
                        : 'text-[var(--text-dim)]/40 cursor-not-allowed'
                    }`}
                  >
                    <RotateCcw size={12} />
                    <span>Reset all progress</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center: Session Progress Dots */}
      <div
        className="hidden sm:flex items-center gap-1.5 overflow-hidden py-1"
        aria-label="Groove progress"
      >
        {activeGroove.snippets.map((snip, idx) => {
          const isCurrent = idx === activeSnippetIndex;
          const isDone = completedSnippetIds.has(snip.id);
          return (
            <button
              key={snip.id}
              type="button"
              onClick={() => onSelectSnippet(idx)}
              title={snip.label}
              className={`rounded-full transition-all duration-200 ${
                isCurrent
                  ? 'w-4 h-2 bg-[var(--dot-active)]'
                  : isDone
                    ? 'w-2 h-2 bg-[var(--dot-done)] hover:opacity-80'
                    : 'w-2 h-2 bg-[var(--dot-pending)] hover:bg-[var(--text-dim)]'
              }`}
            />
          );
        })}
      </div>

      {/* Right: Practice/Test mode, Strict & Ghost-Fade toggles */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 font-mono text-[12px]"
          data-tour="mode-toggle"
        >
          <button
            type="button"
            onClick={() => onChangeMode('practice')}
            className={`px-2 py-1 rounded-md transition-colors ${
              mode === 'practice'
                ? 'bg-[var(--surface-elevated)] text-[var(--text)]'
                : 'text-[var(--text-dim)] hover:text-[var(--text-muted)]'
            }`}
            title="Practice with ghost code visible"
          >
            Practice
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('test')}
            className={`px-2 py-1 rounded-md transition-colors ${
              mode === 'test'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-dim)] hover:text-[var(--text-muted)]'
            }`}
            title="Recall this drill from memory using the comments"
          >
            Test
          </button>
        </div>

        <div className="flex items-center gap-2" data-tour="typing-toggles">
          <button
            type="button"
            onClick={onToggleStrictMode}
            className={`px-2.5 py-1.5 rounded-lg border text-[12px] font-mono transition-colors ${
              strictMode
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                : 'bg-transparent border-[var(--border)] text-[var(--text-dim)] hover:text-[var(--text-muted)]'
            }`}
            title="Toggle error handling mode (Flow-Soft vs Strict)"
          >
            {strictMode ? 'Strict' : 'Soft'}
          </button>

          <button
            type="button"
            onClick={onToggleGhostFade}
            className={`px-2.5 py-1.5 rounded-lg border text-[12px] font-mono transition-colors ${
              ghostFadeEnabled
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                : 'bg-transparent border-[var(--border)] text-[var(--text-dim)] hover:text-[var(--text-muted)]'
            }`}
            title="Toggle Ghost-Fade passive muscle memory"
          >
            Ghost-Fade:{ghostFadeEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </header>
  );
}
