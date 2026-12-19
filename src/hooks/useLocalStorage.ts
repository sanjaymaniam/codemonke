import { useCallback, useEffect, useState } from 'react';
import type { GrooveId, PersistedState, ThemeId, UserPreferences } from '../types';

const STORAGE_KEY = 'codemonke:v1';
const LEGACY_STORAGE_KEY = 'goflow:v1';

const DEFAULT_PREFERENCES: UserPreferences = {
  soundEnabled: false,
  ghostFadeEnabled: true,
  strictMode: false,
  theme: 'tokyo-night',
};

const DEFAULT_STATE: PersistedState = {
  preferences: DEFAULT_PREFERENCES,
  completedSnippetIds: [],
  idiomExposure: {},
  lastGrooveId: 'concurrency',
  onboardingCompleted: false,
};

function readInitialState(): PersistedState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const theme = parsed.preferences?.theme;
    const validTheme: ThemeId =
      theme === 'tokyo-night' || theme === 'catppuccin' || theme === 'gruvbox'
        ? theme
        : 'tokyo-night';

    const completedSnippetIds = Array.isArray(parsed.completedSnippetIds)
      ? parsed.completedSnippetIds
      : [];

    return {
      preferences: {
        soundEnabled: Boolean(parsed.preferences?.soundEnabled),
        ghostFadeEnabled:
          parsed.preferences?.ghostFadeEnabled !== undefined
            ? Boolean(parsed.preferences.ghostFadeEnabled)
            : true,
        strictMode: Boolean(parsed.preferences?.strictMode),
        theme: validTheme,
      },
      completedSnippetIds,
      idiomExposure:
        parsed.idiomExposure && typeof parsed.idiomExposure === 'object'
          ? parsed.idiomExposure
          : {},
      lastGrooveId: parsed.lastGrooveId ?? 'concurrency',
      onboardingCompleted:
        parsed.onboardingCompleted !== undefined
          ? Boolean(parsed.onboardingCompleted)
          : completedSnippetIds.length > 0,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function usePersistedState() {
  const [state, setState] = useState<PersistedState>(readInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [state]);

  // Sync data-theme attribute immediately on mount and theme change
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.preferences.theme);
  }, [state.preferences.theme]);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const setLastGrooveId = useCallback((grooveId: GrooveId) => {
    setState((prev) => ({ ...prev, lastGrooveId: grooveId }));
  }, []);

  const markSnippetCompleted = useCallback((snippetId: string) => {
    setState((prev) => {
      if (prev.completedSnippetIds.includes(snippetId)) return prev;
      return {
        ...prev,
        completedSnippetIds: [...prev.completedSnippetIds, snippetId],
      };
    });
  }, []);

  const setIdiomExposure = useCallback(
    (updater: (prev: PersistedState['idiomExposure']) => PersistedState['idiomExposure']) => {
      setState((prev) => ({
        ...prev,
        idiomExposure: updater(prev.idiomExposure),
      }));
    },
    []
  );

  const setOnboardingCompleted = useCallback((completed: boolean) => {
    setState((prev) => ({ ...prev, onboardingCompleted: completed }));
  }, []);

  const resetAllProgress = useCallback(() => {
    setState((prev) => ({
      ...prev,
      completedSnippetIds: [],
      idiomExposure: {},
    }));
  }, []);

  return {
    state,
    updatePreferences,
    setLastGrooveId,
    markSnippetCompleted,
    setIdiomExposure,
    setOnboardingCompleted,
    resetAllProgress,
  };
}
