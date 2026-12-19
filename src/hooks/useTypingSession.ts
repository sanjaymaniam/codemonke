import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../engine/audio';
import { getGhostFadeOpacity, HESITATION_REVEAL_MS } from '../engine/ghostFade';
import { tokenizeSnippet } from '../engine/tokenizer';
import {
  advancePastAutoIndentAndBlanks,
  calculateMetrics,
  createInitialTypingState,
  rewindBackspace,
  type TypingState,
} from '../engine/typingEngine';
import type { IdiomExposure, Snippet } from '../types';

interface UseTypingSessionOptions {
  snippet: Snippet;
  mode: 'practice' | 'test';
  soundEnabled: boolean;
  ghostFadeEnabled: boolean;
  strictMode: boolean;
  idiomExposure: Record<string, IdiomExposure>;
  isOverlayOpen: boolean;
  onComplete: (snippet: Snippet, fadeKeys: string[]) => void;
  onNextSnippet: () => void;
  onToggleCuriosity: () => void;
  onOpenGroovePicker: () => void;
}

export function useTypingSession({
  snippet,
  mode,
  soundEnabled,
  ghostFadeEnabled,
  strictMode,
  idiomExposure,
  isOverlayOpen,
  onComplete,
  onNextSnippet,
  onToggleCuriosity,
  onOpenGroovePicker,
}: UseTypingSessionOptions) {
  const tokenized = useMemo(() => tokenizeSnippet(snippet), [snippet]);
  const [typingState, setTypingState] = useState<TypingState>(() =>
    createInitialTypingState(tokenized.tokens)
  );
  const [revealedRangeIds, setRevealedRangeIds] = useState<Set<string>>(() => new Set());
  const [revealedLines, setRevealedLines] = useState<Set<number>>(() => new Set());
  const [revealedCharIndices, setRevealedCharIndices] = useState<Set<number>>(() => new Set());
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isPeeking, setIsPeeking] = useState(false);
  const [isTypingActive, setIsTypingActive] = useState(false);
  const [caretShakeCount, setCaretShakeCount] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const lastKeystrokeAtRef = useRef<number>(0);
  const lastTabAtRef = useRef<number>(0);
  const idleTimerRef = useRef<number | null>(null);
  const hesitationTimerRef = useRef<number | null>(null);
  const completedRef = useRef<boolean>(false);

  const isCompleted = typingState.completedAt !== null;

  const resetSession = useCallback(() => {
    completedRef.current = false;
    setTypingState(createInitialTypingState(tokenized.tokens));
    setRevealedRangeIds(new Set());
    setRevealedLines(new Set());
    setRevealedCharIndices(new Set());
    setHintsUsed(0);
    setIsPeeking(false);
    setIsTypingActive(false);
    setCaretShakeCount(0);
    setNowTick(Date.now());
    lastTabAtRef.current = 0;
  }, [tokenized.tokens]);

  // Reset whenever snippet or mode changes
  useEffect(() => {
    resetSession();
  }, [snippet.id, mode, resetSession]);

  /** Reveal the next unrevealed word/token on the current line (gentle hint) */
  const revealNextTokenHint = useCallback(() => {
    if (isCompleted) return;
    const start = typingState.cursorIndex;
    const current = tokenized.tokens[start];
    if (!current) return;

    const line = current.line;
    let end = start;
    // Skip any leading spaces on token start
    while (end < tokenized.tokens.length && tokenized.tokens[end].line === line && tokenized.tokens[end].char === ' ') {
      end++;
    }
    while (
      end < tokenized.tokens.length &&
      tokenized.tokens[end].line === line &&
      tokenized.tokens[end].char !== ' ' &&
      tokenized.tokens[end].char !== '\n'
    ) {
      end++;
    }
    if (end === start) end = Math.min(start + 1, tokenized.tokens.length);

    setRevealedCharIndices((prev) => {
      const next = new Set(prev);
      for (let i = start; i < end; i++) next.add(i);
      return next;
    });
    setHintsUsed((h) => h + 1);
  }, [isCompleted, tokenized.tokens, typingState.cursorIndex]);

  /** Reveal the entire current line as ghost text */
  const revealCurrentLineHint = useCallback(() => {
    if (isCompleted) return;
    const current = tokenized.tokens[typingState.cursorIndex];
    if (!current) return;
    setRevealedLines((prev) => {
      if (prev.has(current.line)) return prev;
      const next = new Set(prev);
      next.add(current.line);
      return next;
    });
    setHintsUsed((h) => h + 1);
  }, [isCompleted, tokenized.tokens, typingState.cursorIndex]);

  const togglePeek = useCallback(() => {
    setIsPeeking((prev) => {
      if (!prev) setHintsUsed((h) => h + 1);
      return !prev;
    });
  }, []);

  // Keep live WPM gently updating every 500ms while actively typing
  useEffect(() => {
    if (!typingState.startedAt || typingState.completedAt) return;
    const interval = window.setInterval(() => {
      setNowTick(Date.now());
    }, 500);
    return () => window.clearInterval(interval);
  }, [typingState.startedAt, typingState.completedAt]);

  // Ghost-Fade 1200ms hesitation auto-reveal timer
  useEffect(() => {
    if (hesitationTimerRef.current !== null) {
      window.clearTimeout(hesitationTimerRef.current);
      hesitationTimerRef.current = null;
    }

    if (isCompleted || isOverlayOpen || !ghostFadeEnabled) return;
    const currentToken = tokenized.tokens[typingState.cursorIndex];
    if (!currentToken || !currentToken.fadeRangeId || !currentToken.fadeKey) return;

    const currentOpacity = getGhostFadeOpacity(
      currentToken.fadeKey,
      currentToken.fadeRangeId,
      idiomExposure,
      ghostFadeEnabled,
      revealedRangeIds
    );

    if (currentOpacity < 1) {
      const rangeId = currentToken.fadeRangeId;
      hesitationTimerRef.current = window.setTimeout(() => {
        setRevealedRangeIds((prev) => {
          if (prev.has(rangeId)) return prev;
          const next = new Set(prev);
          next.add(rangeId);
          return next;
        });
      }, HESITATION_REVEAL_MS);
    }

    return () => {
      if (hesitationTimerRef.current !== null) {
        window.clearTimeout(hesitationTimerRef.current);
      }
    };
  }, [
    typingState.cursorIndex,
    isCompleted,
    isOverlayOpen,
    ghostFadeEnabled,
    idiomExposure,
    revealedRangeIds,
    tokenized.tokens,
  ]);

  const markTypingPulse = useCallback(() => {
    lastKeystrokeAtRef.current = Date.now();
    setIsTypingActive(true);
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      setIsTypingActive(false);
    }, 1500);
  }, []);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      if (hesitationTimerRef.current !== null) window.clearTimeout(hesitationTimerRef.current);
    };
  }, []);

  // Global keyboard handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts with modifiers
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      // Ignore typing when focus is inside a native input/select/textarea
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      // Esc opens Groove picker (unless overlay handles closing itself)
      if (e.key === 'Escape') {
        if (!isOverlayOpen) {
          e.preventDefault();
          onOpenGroovePicker();
        }
        return;
      }

      // If dropdown/popover overlay is open, ignore typing keystrokes
      if (isOverlayOpen) return;

      // Prevent browser scrolling/focus shift on Space and Tab
      if (e.key === ' ' || e.key === 'Tab') {
        e.preventDefault();
      }

      // Tab + Enter restarts current snippet
      if (e.key === 'Tab') {
        lastTabAtRef.current = Date.now();
        return;
      }

      if (e.key === 'Enter' && Date.now() - lastTabAtRef.current < 1000) {
        e.preventDefault();
        resetSession();
        return;
      }

      // Completed state: Enter advances to next snippet
      if (completedRef.current) {
        if (e.key === 'Enter') {
          e.preventDefault();
          onNextSnippet();
        } else if (e.key === '?') {
          e.preventDefault();
          onToggleCuriosity();
        }
        return;
      }

      // '?' opens curiosity card ONLY if '?' isn't the exact next expected character
      const currentExpected = tokenized.tokens[typingState.cursorIndex]?.char;
      if (e.key === '?' && currentExpected !== '?') {
        e.preventDefault();
        onToggleCuriosity();
        return;
      }

      // Backspace handling
      if (e.key === 'Backspace') {
        e.preventDefault();
        markTypingPulse();
        setTypingState((prev) => rewindBackspace(prev, tokenized.tokens));
        return;
      }

      // Ignore non-character navigation/modifier keys
      if (e.key !== 'Enter' && e.key.length !== 1) return;

      e.preventDefault();
      const inputChar = e.key === 'Enter' ? '\n' : e.key;
      const expectedToken = tokenized.tokens[typingState.cursorIndex];
      if (!expectedToken) return;

      markTypingPulse();

      const isCorrect = inputChar === expectedToken.char;

      // Reveal faded token (and single char in Test mode) on incorrect keystroke
      if (!isCorrect) {
        if (expectedToken.fadeRangeId) {
          const rangeId = expectedToken.fadeRangeId;
          setRevealedRangeIds((prev) => {
            if (prev.has(rangeId)) return prev;
            const next = new Set(prev);
            next.add(rangeId);
            return next;
          });
        }
        if (mode === 'test') {
          const idx = expectedToken.index;
          setRevealedCharIndices((prev) => {
            if (prev.has(idx)) return prev;
            const next = new Set(prev);
            next.add(idx);
            return next;
          });
        }
      }

      // Strict mode: gently shake caret and block progression
      if (!isCorrect && strictMode) {
        setCaretShakeCount((c) => c + 1);
        setTypingState((prev) => ({
          ...prev,
          startedAt: prev.startedAt ?? Date.now(),
          totalKeystrokes: prev.totalKeystrokes + 1,
          errorKeystrokes: prev.errorKeystrokes + 1,
          consecutiveCorrect: 0,
        }));
        if (soundEnabled) soundEngine.playSoftBump();
        return;
      }

      if (soundEnabled) {
        soundEngine.playKeyClick(
          isCorrect ? typingState.consecutiveCorrect : 0,
          inputChar === '\n'
        );
      }

      setTypingState((prev) => {
        const now = Date.now();
        const startedAt = prev.startedAt ?? now;
        const nextErrors = new Set(prev.errorIndices);
        const nextAutoSkipped = new Set(prev.autoSkippedIndices);

        // Don't finish the snippet on an incorrect final character; wait for the right key
        const wouldFinish = prev.cursorIndex + 1 >= tokenized.tokens.length;
        if (!isCorrect && wouldFinish) {
          nextErrors.add(prev.cursorIndex);
          setCaretShakeCount((c) => c + 1);
          return {
            ...prev,
            startedAt,
            errorIndices: nextErrors,
            totalKeystrokes: prev.totalKeystrokes + 1,
            errorKeystrokes: prev.errorKeystrokes + 1,
            consecutiveCorrect: 0,
          };
        }

        if (!isCorrect) {
          nextErrors.add(prev.cursorIndex);
        } else {
          nextErrors.delete(prev.cursorIndex);
        }

        let nextCursor = prev.cursorIndex + 1;
        // On Enter pressing a '\n', auto-skip leading indentation and blank lines
        if (inputChar === '\n' && expectedToken.char === '\n') {
          nextCursor = advancePastAutoIndentAndBlanks(
            tokenized.tokens,
            nextCursor,
            nextAutoSkipped
          );
        }

        const finished = nextCursor >= tokenized.tokens.length;
        const completedAt = finished ? now : null;

        if (finished && !completedRef.current) {
          completedRef.current = true;
          setIsTypingActive(false);
          if (soundEnabled) soundEngine.playCompletionChime();
          const fadeKeys = tokenized.fadeRanges.map((r) => r.fadeKey);
          // Defer side-effect slightly outside reducer purity
          window.setTimeout(() => onComplete(snippet, fadeKeys), 0);
        }

        return {
          cursorIndex: nextCursor,
          errorIndices: nextErrors,
          totalKeystrokes: prev.totalKeystrokes + 1,
          errorKeystrokes: prev.errorKeystrokes + (isCorrect ? 0 : 1),
          startedAt,
          completedAt,
          consecutiveCorrect: isCorrect ? prev.consecutiveCorrect + 1 : 0,
          autoSkippedIndices: nextAutoSkipped,
        };
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isOverlayOpen,
    onOpenGroovePicker,
    onNextSnippet,
    onToggleCuriosity,
    onComplete,
    resetSession,
    markTypingPulse,
    soundEnabled,
    strictMode,
    mode,
    snippet,
    tokenized,
    typingState.cursorIndex,
    typingState.consecutiveCorrect,
  ]);

  const metrics = useMemo(
    () => calculateMetrics(typingState, tokenized.tokens, nowTick),
    [typingState, tokenized.tokens, nowTick]
  );

  return {
    tokenized,
    typingState,
    revealedRangeIds,
    revealedLines,
    revealedCharIndices,
    hintsUsed,
    isPeeking,
    isTypingActive,
    isCompleted,
    caretShakeCount,
    metrics,
    resetSession,
    revealNextTokenHint,
    revealCurrentLineHint,
    togglePeek,
  };
}
