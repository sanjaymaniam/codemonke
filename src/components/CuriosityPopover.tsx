import { useEffect } from 'react';
import { X, Sparkles, ChevronRight } from 'lucide-react';
import type { CuriosityNote } from '../types';

interface CuriosityPopoverProps {
  note: CuriosityNote;
  noteIndex: number;
  totalNotes: number;
  onNext: () => void;
  onClose: () => void;
}

/** Renders inline `code` and **bold** spans cleanly inside curiosity notes. */
function renderInlineRichText(text: string) {
  const parts = text.split(/(``[^`]+``|`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('``') && part.endsWith('``') && part.length > 4) {
      return (
        <code
          key={idx}
          className="font-mono text-[0.9em] px-1 py-0.5 rounded bg-[var(--surface)] text-[var(--text)]"
        >
          {part.slice(2, -2).trim()}
        </code>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-mono text-[0.9em] px-1 py-0.5 rounded bg-[var(--surface)] text-[var(--text)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function CuriosityPopover({
  note,
  noteIndex,
  totalNotes,
  onNext,
  onClose,
}: CuriosityPopoverProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === '?') {
        e.preventDefault();
        e.stopPropagation();
        onNext();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [onClose, onNext]);

  return (
    <div
      className="w-full max-w-[540px] mx-auto px-6 mt-5 z-40 animate-popover"
      role="dialog"
      aria-label={note.title}
    >
      <div className="rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-xl p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles size={14} className="text-[var(--accent)] shrink-0" />
            <h3 className="text-[14px] font-semibold text-[var(--text)] truncate">
              {note.title}
            </h3>
            <code className="hidden sm:inline-block font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--surface)] text-[var(--text-muted)] truncate max-w-[180px]">
              {note.match}
            </code>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {totalNotes > 1 && (
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md font-mono text-[11px] text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
                title="Cycle note (?)"
              >
                <span>
                  {noteIndex + 1}/{totalNotes}
                </span>
                <ChevronRight size={12} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
              aria-label="Close curiosity note"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--text)]/90">
          {renderInlineRichText(note.explanation)}
        </p>

        {note.contrast && (
          <p className="mt-2 pt-2 border-t border-[var(--border)] text-[12px] leading-relaxed text-[var(--text-muted)]">
            {renderInlineRichText(note.contrast)}
          </p>
        )}
      </div>
    </div>
  );
}
