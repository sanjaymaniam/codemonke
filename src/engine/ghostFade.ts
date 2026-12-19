import type { IdiomExposure } from '../types';

export const HESITATION_REVEAL_MS = 1200;

/**
 * Computes the untyped ghost-text opacity for a character token.
 * - Reps 1–2 (or 0 prior reps): 1.0 (standard dim ghost)
 * - Rep 3: 0.40
 * - Reps 4+: 0.12 (barely visible outline)
 */
export function getGhostFadeOpacity(
  fadeKey: string | undefined,
  fadeRangeId: string | undefined,
  idiomExposure: Record<string, IdiomExposure>,
  ghostFadeEnabled: boolean,
  revealedRangeIds: Set<string>
): number {
  if (!ghostFadeEnabled || !fadeKey) return 1;
  if (fadeRangeId && revealedRangeIds.has(fadeRangeId)) return 1;

  const reps = idiomExposure[fadeKey]?.reps ?? 0;
  if (reps >= 4) return 0.12;
  if (reps === 3) return 0.4;
  return 1;
}

/**
 * Increments exposure count for every unique fadeKey present in the completed snippet.
 */
export function recordSnippetExposure(
  existing: Record<string, IdiomExposure>,
  fadeKeys: Iterable<string>,
  now: number = Date.now()
): Record<string, IdiomExposure> {
  const next: Record<string, IdiomExposure> = { ...existing };
  const uniqueKeys = new Set(fadeKeys);
  for (const key of uniqueKeys) {
    if (!key) continue;
    const prev = next[key];
    next[key] = {
      reps: (prev?.reps ?? 0) + 1,
      lastSeenAt: now,
    };
  }
  return next;
}
