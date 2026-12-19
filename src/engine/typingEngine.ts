import type { CharToken } from '../types';

export interface TypingState {
  cursorIndex: number;
  /** Map from token index -> whether the user typed it wrong (Flow-Soft mode) */
  errorIndices: Set<number>;
  /** Total non-auto-indent keystrokes attempted (correct + incorrect) */
  totalKeystrokes: number;
  /** Total incorrect keystrokes (used for accuracy) */
  errorKeystrokes: number;
  startedAt: number | null;
  completedAt: number | null;
  consecutiveCorrect: number;
  /** Token index marked auto-skipped (leading indent & blank lines) */
  autoSkippedIndices: Set<number>;
}

export function createInitialTypingState(tokens: CharToken[]): TypingState {
  const autoSkippedIndices = new Set<number>();
  let cursorIndex = 0;
  // Skip any leading blank/indent chars at very start if present
  while (cursorIndex < tokens.length && (tokens[cursorIndex].isAutoIndent || tokens[cursorIndex].char === '\n')) {
    autoSkippedIndices.add(cursorIndex);
    cursorIndex++;
  }

  return {
    cursorIndex,
    errorIndices: new Set<number>(),
    totalKeystrokes: 0,
    errorKeystrokes: 0,
    startedAt: null,
    completedAt: null,
    consecutiveCorrect: 0,
    autoSkippedIndices,
  };
}

/**
 * Advances past all contiguous auto-indent characters AND completely empty blank lines
 * after pressing Enter on a newline token.
 */
export function advancePastAutoIndentAndBlanks(
  tokens: CharToken[],
  startIndex: number,
  autoSkipped: Set<number>
): number {
  let idx = startIndex;
  while (idx < tokens.length) {
    const t = tokens[idx];
    if (t.isAutoIndent || t.char === '\n') {
      autoSkipped.add(idx);
      idx++;
    } else {
      break;
    }
  }
  return idx;
}

export function calculateMetrics(
  state: TypingState,
  tokens: CharToken[],
  now: number = Date.now()
): { wpm: number; accuracy: number; elapsedMs: number } {
  if (!state.startedAt) {
    return { wpm: 0, accuracy: 100, elapsedMs: 0 };
  }

  const endTime = state.completedAt ?? now;
  const elapsedMs = Math.max(endTime - state.startedAt, 250);
  const elapsedMinutes = elapsedMs / 60000;

  // Count correctly typed non-auto-indent chars up to cursorIndex
  let correctChars = 0;
  for (let i = 0; i < state.cursorIndex && i < tokens.length; i++) {
    if (tokens[i].isAutoIndent || state.autoSkippedIndices.has(i)) continue;
    if (!state.errorIndices.has(i)) {
      correctChars++;
    }
  }

  const rawWpm = Math.round(correctChars / 5 / elapsedMinutes);
  const wpm = Number.isFinite(rawWpm) ? Math.min(rawWpm, 300) : 0;

  const accuracy =
    state.totalKeystrokes === 0
      ? 100
      : Math.max(
          0,
          Math.min(100, Math.round(((state.totalKeystrokes - state.errorKeystrokes) / state.totalKeystrokes) * 100))
        );

  return { wpm, accuracy, elapsedMs };
}

export function getExpectedChar(tokens: CharToken[], cursorIndex: number): string | null {
  if (cursorIndex < 0 || cursorIndex >= tokens.length) return null;
  return tokens[cursorIndex].char;
}

export function rewindBackspace(state: TypingState, tokens: CharToken[]): TypingState {
  if (state.cursorIndex <= 0) return state;

  let newIndex = state.cursorIndex - 1;
  const nextAutoSkipped = new Set(state.autoSkippedIndices);

  // Rewind past auto-skipped blank lines & leading indentation back to the previous line's '\n'
  while (newIndex > 0 && (tokens[newIndex].isAutoIndent || nextAutoSkipped.has(newIndex))) {
    nextAutoSkipped.delete(newIndex);
    newIndex--;
  }

  // Also clear any error at newIndex
  const nextErrors = new Set(state.errorIndices);
  nextErrors.delete(newIndex);

  return {
    ...state,
    cursorIndex: newIndex,
    errorIndices: nextErrors,
    autoSkippedIndices: nextAutoSkipped,
    completedAt: null,
  };
}
