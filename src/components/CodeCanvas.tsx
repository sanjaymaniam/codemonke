import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { getGhostFadeOpacity } from '../engine/ghostFade';
import { describeGoLines } from '../engine/lineComment';
import type { CharToken, IdiomExposure, TokenizedSnippet } from '../types';

interface CodeCanvasProps {
  label: string;
  mode: 'practice' | 'test';
  tokenized: TokenizedSnippet;
  cursorIndex: number;
  errorIndices: Set<number>;
  autoSkippedIndices: Set<number>;
  idiomExposure: Record<string, IdiomExposure>;
  ghostFadeEnabled: boolean;
  revealedRangeIds: Set<string>;
  revealedLines: Set<number>;
  revealedCharIndices: Set<number>;
  isPeeking: boolean;
  isTypingActive: boolean;
  isCompleted: boolean;
  caretShakeCount: number;
  onClickCuriosity: (noteId: string) => void;
}

interface CaretPos {
  x: number;
  y: number;
  height: number;
  visible: boolean;
}

export function CodeCanvas({
  label,
  mode,
  tokenized,
  cursorIndex,
  errorIndices,
  autoSkippedIndices,
  idiomExposure,
  ghostFadeEnabled,
  revealedRangeIds,
  revealedLines,
  revealedCharIndices,
  isPeeking,
  isTypingActive,
  isCompleted,
  caretShakeCount,
  onClickCuriosity,
}: CodeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const charRefs = useRef<Map<number, HTMLSpanElement>>(new Map());
  const [caretPos, setCaretPos] = useState<CaretPos>({
    x: 0,
    y: 0,
    height: 28,
    visible: false,
  });

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const targetEl =
      charRefs.current.get(cursorIndex) ??
      charRefs.current.get(Math.max(0, tokenized.tokens.length - 1));

    if (!targetEl) {
      setCaretPos((prev) => ({ ...prev, visible: false }));
      return;
    }

    const updatePosition = () => {
      const containerRect = container.getBoundingClientRect();
      const rect = targetEl.getBoundingClientRect();
      const isPastEnd = cursorIndex >= tokenized.tokens.length;

      setCaretPos({
        x: (isPastEnd ? rect.right : rect.left) - containerRect.left + container.scrollLeft,
        y: rect.top - containerRect.top + container.scrollTop + 2,
        height: Math.max(rect.height - 4, 20),
        visible: !isCompleted,
      });
    };

    // Keep active line comfortably visible inside scrollable canvas
    const containerRect = container.getBoundingClientRect();
    const rect = targetEl.getBoundingClientRect();
    const marginY = 48;
    if (rect.top < containerRect.top + marginY) {
      container.scrollTop -= containerRect.top + marginY - rect.top;
    } else if (rect.bottom > containerRect.bottom - marginY) {
      container.scrollTop += rect.bottom - (containerRect.bottom - marginY);
    }

    updatePosition();

    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [cursorIndex, isCompleted, tokenized.tokens.length, tokenized]);

  const rawLines = useMemo(
    () =>
      tokenized.lines.map((lineTokens) =>
        lineTokens
          .map((t) => (t.char === '\n' ? '' : t.char === '\t' ? '    ' : t.char))
          .join('')
      ),
    [tokenized.lines]
  );

  const lineComments = useMemo(() => describeGoLines(rawLines), [rawLines]);

  const setCharRef = (index: number) => (el: HTMLSpanElement | null) => {
    if (el) charRefs.current.set(index, el);
    else charRefs.current.delete(index);
  };

  const renderCharCell = (token: CharToken) => {
    const isTyped = token.index < cursorIndex;
    const isError = errorIndices.has(token.index);
    const isAutoSkipped = autoSkippedIndices.has(token.index);
    const isNewline = token.char === '\n';

    // Untyped ghost opacity for Ghost-Fade
    const ghostOpacity =
      !isTyped && !token.isAutoIndent && !isNewline
        ? getGhostFadeOpacity(
            token.fadeKey,
            token.fadeRangeId,
            idiomExposure,
            ghostFadeEnabled,
            revealedRangeIds
          )
        : 1;

    // Visual text representation
    const displayText = token.char === '\t' ? '    ' : isNewline ? '↵' : token.char;

    const isMaskedInTest =
      mode === 'test' &&
      !isTyped &&
      !isNewline &&
      !token.isAutoIndent &&
      token.char !== ' ' &&
      token.char !== '\t' &&
      !isPeeking &&
      !revealedLines.has(token.line) &&
      !revealedCharIndices.has(token.index);

    // Color determination (Paint-the-Code)
    let color = isMaskedInTest ? 'transparent' : 'var(--ghost)';
    let backgroundColor: string | undefined;

    if (isTyped) {
      if (isError) {
        color = 'var(--error-text)';
        backgroundColor = 'var(--error-bg)';
      } else if (isAutoSkipped || token.isAutoIndent) {
        color = 'var(--ghost)';
      } else {
        color = token.color;
      }
    } else if (isError && token.index === cursorIndex) {
      color = 'var(--error-text)';
      backgroundColor = 'var(--error-bg)';
    }

    const hasCuriosity = Boolean(token.curiosityNoteId) && !isNewline && !isMaskedInTest;

    return (
      <span
        key={token.index}
        ref={setCharRef(token.index)}
        onClick={
          hasCuriosity
            ? (e) => {
                e.stopPropagation();
                onClickCuriosity(token.curiosityNoteId!);
              }
            : undefined
        }
        title={hasCuriosity ? 'Click to learn about this Go idiom (?)' : undefined}
        style={{
          color,
          backgroundColor,
          borderBottom: isMaskedInTest ? '1.5px solid var(--border)' : undefined,
          opacity: isNewline
            ? isTyped
              ? 0.25
              : cursorIndex === token.index
                ? 0.7
                : 0.14
            : isMaskedInTest
              ? 0.7
              : ghostOpacity,
        }}
        className={`char-cell rounded-[2px] ${
          hasCuriosity ? 'curiosity-underline' : ''
        } ${isNewline ? 'text-[0.72em] pl-1 align-middle select-none' : ''}`}
      >
        {displayText}
      </span>
    );
  };

  return (
    <div className="w-full max-w-[740px] mx-auto px-6" data-tour="code-canvas">
      {/* Subtle 1-line dim label above snippet */}
      <div className="font-mono text-[14px] text-[var(--text-dim)] mb-5 flex items-center gap-2 select-none">
        <span>// {label}</span>
      </div>

      {/* Code canvas */}
      <div
        ref={containerRef}
        className="relative font-mono text-[17.5px] sm:text-[18.5px] leading-[1.6] tracking-[-0.01em] whitespace-pre overflow-x-auto max-h-[66vh] overflow-y-auto pb-2 select-none"
        aria-label={`Code snippet: ${label}`}
      >
        {/* Smooth Caret */}
        {caretPos.visible && (
          <div
            key={caretShakeCount}
            aria-hidden="true"
            style={{
              transform: `translate3d(${caretPos.x}px, ${caretPos.y}px, 0)`,
              height: `${caretPos.height}px`,
              transition: 'transform 60ms linear',
            }}
            className={`absolute top-0 left-0 w-[2.2px] rounded-full bg-[var(--caret)] pointer-events-none z-10 ${
              caretShakeCount > 0 ? 'caret-shake' : ''
            } ${!isTypingActive ? 'caret-idle' : ''}`}
          />
        )}

        {tokenized.lines.map((lineTokens, lineIdx) => {
          const onlyNewline = lineTokens.length === 1 && lineTokens[0].char === '\n';
          const rawLineText = rawLines[lineIdx] ?? '';
          const leadingSpaces = rawLineText.match(/^\s*/)?.[0] ?? '';
          const commentText = onlyNewline ? '' : lineComments[lineIdx] ?? '';
          const isCurrentLine = lineTokens.some((t) => t.index === cursorIndex);

          return (
            <div key={lineIdx} className={onlyNewline ? 'h-[0.75em]' : 'mt-[0.45em] first:mt-0'}>
              {commentText && (
                <div
                  aria-hidden="true"
                  className={`font-mono text-[0.72em] leading-[1.35] select-none pointer-events-none transition-opacity duration-200 ${
                    isCurrentLine ? 'opacity-95' : 'opacity-60'
                  }`}
                  style={{ color: 'var(--syn-comment)' }}
                >
                  {leadingSpaces}// {commentText}
                </div>
              )}
              <div className={onlyNewline ? 'h-[0.75em]' : 'min-h-[1.55em]'}>
                {lineTokens.map(renderCharCell)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
