import { useEffect, useRef } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import type { Groove, GrooveId } from '../types';

interface TopBarProps {
  grooves: Groove[];
  activeGroove: Groove;
  activeSnippetIndex: number;
  completedSnippetIds: Set<string>;
  mode: 'practice' | 'test';
  ghostFadeEnabled: boolean;
  strictMode: boolean;
  isTypingActive: boolean;
  isGrooveMenuOpen: boolean;
  onToggleGrooveMenu: () => void;
  onCloseGrooveMenu: () => void;
  onSelectGroove: (grooveId: GrooveId) => void;
  onSelectSnippet: (index: number) => void;
  onChangeMode: (mode: 'practice' | 'test') => void;
  onToggleGhostFade: () => void;
  onToggleStrictMode: () => void;
}

export function TopBar({
  grooves,
  activeGroove,
  activeSnippetIndex,
  completedSnippetIds,
  mode,
  ghostFadeEnabled,
  strictMode,
  isTypingActive,
  isGrooveMenuOpen,
  onToggleGrooveMenu,
  onCloseGrooveMenu,
  onSelectGroove,
  onSelectSnippet,
  onChangeMode,
  onToggleGhostFade,
  onToggleStrictMode,
}: TopBarProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isGrooveMenuOpen) return;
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
            <div className="absolute left-0 top-[calc(100%+8px)] w-[300px] rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-2xl p-1.5 z-50 animate-popover">
              <div className="px-2.5 py-1.5 text-[11px] uppercase tracking-wider text-[var(--text-dim)] font-medium">
                🍌 Go by Example · Monke Packs
              </div>
              <div className="max-h-[360px] overflow-y-auto space-y-0.5">
                {grooves.map((groove) => {
                  const isActive = groove.id === activeGroove.id;
                  const doneCount = groove.snippets.filter((s) =>
                    completedSnippetIds.has(s.id)
                  ).length;
                  return (
                    <button
                      key={groove.id}
                      type="button"
                      onClick={() => {
                        onSelectGroove(groove.id);
                        onCloseGrooveMenu();
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors flex items-start justify-between gap-2 ${
                        isActive
                          ? 'bg-[var(--accent-soft)] text-[var(--text)]'
                          : 'hover:bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium flex items-center gap-1.5">
                          <span>{groove.title}</span>
                          {isActive && <Check size={12} className="text-[var(--accent)]" />}
                        </div>
                        <div className="text-[11px] text-[var(--text-dim)] truncate mt-0.5">
                          {groove.subtitle}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-[var(--text-dim)] shrink-0 mt-0.5">
                        {doneCount}/{groove.snippets.length}
                      </span>
                    </button>
                  );
                })}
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
