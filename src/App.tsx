import { useCallback, useEffect, useMemo, useState } from 'react';
import groovesData from './data/grooves.json';
import { BottomBar } from './components/BottomBar';
import { CodeCanvas } from './components/CodeCanvas';
import { CompletionBanner } from './components/CompletionBanner';
import { CuriosityPopover } from './components/CuriosityPopover';
import { OnboardingTour } from './components/OnboardingTour';
import { TopBar } from './components/TopBar';
import { recordSnippetExposure } from './engine/ghostFade';
import { usePersistedState } from './hooks/useLocalStorage';
import { useTypingSession } from './hooks/useTypingSession';
import type { Groove, GrooveId, Snippet, ThemeId } from './types';

const GROOVES = groovesData as Groove[];
const THEMES: ThemeId[] = ['tokyo-night', 'catppuccin', 'gruvbox'];

function App() {
  const {
    state,
    updatePreferences,
    setLastGrooveId,
    markSnippetCompleted,
    setIdiomExposure,
    setOnboardingCompleted,
    resetAllProgress,
  } = usePersistedState();

  const [activeGrooveId, setActiveGrooveId] = useState<GrooveId>(() => {
    const exists = GROOVES.some((g) => g.id === state.lastGrooveId);
    return exists ? state.lastGrooveId : GROOVES[0].id;
  });

  const activeGroove = useMemo(
    () => GROOVES.find((g) => g.id === activeGrooveId) ?? GROOVES[0],
    [activeGrooveId]
  );

  const [activeSnippetIndex, setActiveSnippetIndex] = useState<number>(() => {
    const initialGroove =
      GROOVES.find((g) => g.id === state.lastGrooveId) ?? GROOVES[0];
    const firstIncomplete = initialGroove.snippets.findIndex(
      (s) => !state.completedSnippetIds.includes(s.id)
    );
    return firstIncomplete !== -1 ? firstIncomplete : 0;
  });

  const [isGrooveMenuOpen, setIsGrooveMenuOpen] = useState(false);
  const [activeCuriosityId, setActiveCuriosityId] = useState<string | null>(null);
  const [mode, setMode] = useState<'practice' | 'test'>('practice');
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(
    () => !state.onboardingCompleted
  );

  const handleCloseOnboarding = useCallback(() => {
    setIsOnboardingOpen(false);
    setOnboardingCompleted(true);
  }, [setOnboardingCompleted]);

  const completedSet = useMemo(
    () => new Set(state.completedSnippetIds),
    [state.completedSnippetIds]
  );

  const currentSnippet =
    activeGroove.snippets[activeSnippetIndex] ?? activeGroove.snippets[0];

  // Close curiosity popover and return to practice mode when changing snippet
  useEffect(() => {
    setActiveCuriosityId(null);
    setMode('practice');
  }, [currentSnippet.id]);

  const handleSelectGroove = useCallback(
    (grooveId: GrooveId) => {
      setActiveGrooveId(grooveId);
      setLastGrooveId(grooveId);
      setActiveSnippetIndex(0);
      setActiveCuriosityId(null);
    },
    [setLastGrooveId]
  );

  const handleSelectSnippet = useCallback((idx: number) => {
    setActiveSnippetIndex(idx);
    setActiveCuriosityId(null);
  }, []);

  const handleNextSnippet = useCallback(() => {
    if (activeSnippetIndex + 1 < activeGroove.snippets.length) {
      setActiveSnippetIndex(activeSnippetIndex + 1);
    } else {
      const currentGroovePos = GROOVES.findIndex((g) => g.id === activeGroove.id);
      const nextGroove = GROOVES[(currentGroovePos + 1) % GROOVES.length];
      handleSelectGroove(nextGroove.id);
    }
    setActiveCuriosityId(null);
  }, [activeGroove, activeSnippetIndex, handleSelectGroove]);

  const handleComplete = useCallback(
    (snippet: Snippet, fadeKeys: string[]) => {
      markSnippetCompleted(snippet.id);
      if (fadeKeys.length > 0) {
        setIdiomExposure((prev) => recordSnippetExposure(prev, fadeKeys));
      }
    },
    [markSnippetCompleted, setIdiomExposure]
  );

  const handleToggleCuriosity = useCallback(() => {
    const notes = currentSnippet.curiosityNotes;
    if (notes.length === 0) return;
    setActiveCuriosityId((prev) => {
      if (!prev) return notes[0].id;
      const idx = notes.findIndex((n) => n.id === prev);
      if (idx === -1 || idx + 1 >= notes.length) return null;
      return notes[idx + 1].id;
    });
  }, [currentSnippet.curiosityNotes]);

  const handleSelectCuriosity = useCallback((noteId: string) => {
    setActiveCuriosityId((prev) => (prev === noteId ? null : noteId));
  }, []);

  const handleCycleTheme = useCallback(() => {
    const idx = THEMES.indexOf(state.preferences.theme);
    const nextTheme = THEMES[(idx + 1) % THEMES.length];
    updatePreferences({ theme: nextTheme });
  }, [state.preferences.theme, updatePreferences]);

  const handleCopyCode = useCallback(() => {
    void navigator.clipboard?.writeText(currentSnippet.code);
  }, [currentSnippet.code]);

  const {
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
  } = useTypingSession({
    snippet: currentSnippet,
    mode,
    soundEnabled: state.preferences.soundEnabled,
    ghostFadeEnabled: state.preferences.ghostFadeEnabled,
    strictMode: state.preferences.strictMode,
    idiomExposure: state.idiomExposure,
    isOverlayOpen: isGrooveMenuOpen || activeCuriosityId !== null || isOnboardingOpen,
    onComplete: handleComplete,
    onNextSnippet: handleNextSnippet,
    onToggleCuriosity: handleToggleCuriosity,
    onOpenGroovePicker: () => setIsGrooveMenuOpen(true),
  });

  const activeCuriosityNote = useMemo(
    () =>
      activeCuriosityId
        ? currentSnippet.curiosityNotes.find((n) => n.id === activeCuriosityId) ??
          null
        : null,
    [activeCuriosityId, currentSnippet.curiosityNotes]
  );

  const handleResetProgress = useCallback(() => {
    resetAllProgress();
    setActiveSnippetIndex(0);
    setActiveCuriosityId(null);
    setMode('practice');
    resetSession();
  }, [resetAllProgress, resetSession]);

  const hasProgress =
    state.completedSnippetIds.length > 0 ||
    Object.keys(state.idiomExposure).length > 0;

  const isLastInGroove = activeSnippetIndex === activeGroove.snippets.length - 1;

  return (
    <div
      className="min-h-screen h-full flex flex-col justify-between bg-[var(--bg)] text-[var(--text)]"
      onClick={() => {
        if (activeCuriosityId) setActiveCuriosityId(null);
      }}
    >
      <TopBar
        grooves={GROOVES}
        activeGroove={activeGroove}
        activeSnippetIndex={activeSnippetIndex}
        completedSnippetIds={completedSet}
        hasProgress={hasProgress}
        mode={mode}
        ghostFadeEnabled={state.preferences.ghostFadeEnabled}
        strictMode={state.preferences.strictMode}
        isTypingActive={isTypingActive}
        isGrooveMenuOpen={isGrooveMenuOpen}
        onToggleGrooveMenu={() => setIsGrooveMenuOpen((v) => !v)}
        onCloseGrooveMenu={() => setIsGrooveMenuOpen(false)}
        onSelectGroove={handleSelectGroove}
        onSelectSnippet={handleSelectSnippet}
        onResetProgress={handleResetProgress}
        onChangeMode={setMode}
        onToggleGhostFade={() =>
          updatePreferences({ ghostFadeEnabled: !state.preferences.ghostFadeEnabled })
        }
        onToggleStrictMode={() =>
          updatePreferences({ strictMode: !state.preferences.strictMode })
        }
      />

      {/* Center Stage */}
      <main className="flex-1 flex flex-col justify-center py-6">
        <CodeCanvas
          label={mode === 'test' ? `${currentSnippet.label} · from memory` : currentSnippet.label}
          mode={mode}
          tokenized={tokenized}
          cursorIndex={typingState.cursorIndex}
          errorIndices={typingState.errorIndices}
          autoSkippedIndices={typingState.autoSkippedIndices}
          idiomExposure={state.idiomExposure}
          ghostFadeEnabled={state.preferences.ghostFadeEnabled}
          revealedRangeIds={revealedRangeIds}
          revealedLines={revealedLines}
          revealedCharIndices={revealedCharIndices}
          isPeeking={isPeeking}
          isTypingActive={isTypingActive}
          isCompleted={isCompleted}
          caretShakeCount={caretShakeCount}
          onClickCuriosity={handleSelectCuriosity}
        />

        {isCompleted && (
          <CompletionBanner
            wpm={metrics.wpm}
            accuracy={metrics.accuracy}
            mode={mode}
            hintsUsed={hintsUsed}
            isLastInGroove={isLastInGroove}
            onNext={handleNextSnippet}
            onRestart={resetSession}
            onStartTest={() => setMode('test')}
          />
        )}

        {activeCuriosityNote && (
          <div onClick={(e) => e.stopPropagation()}>
            <CuriosityPopover
              note={activeCuriosityNote}
              noteIndex={currentSnippet.curiosityNotes.findIndex(
                (n) => n.id === activeCuriosityNote.id
              )}
              totalNotes={currentSnippet.curiosityNotes.length}
              onNext={handleToggleCuriosity}
              onClose={() => setActiveCuriosityId(null)}
            />
          </div>
        )}
      </main>

      <BottomBar
        wpm={metrics.wpm}
        accuracy={metrics.accuracy}
        hasStarted={typingState.startedAt !== null}
        mode={mode}
        hintsUsed={hintsUsed}
        isPeeking={isPeeking}
        sourceSlug={currentSnippet.sourceSlug}
        curiosityNotes={currentSnippet.curiosityNotes}
        activeCuriosityId={activeCuriosityId}
        soundEnabled={state.preferences.soundEnabled}
        theme={state.preferences.theme}
        isTypingActive={isTypingActive}
        onSelectCuriosity={handleSelectCuriosity}
        onHintToken={revealNextTokenHint}
        onHintLine={revealCurrentLineHint}
        onTogglePeek={togglePeek}
        onToggleSound={() =>
          updatePreferences({ soundEnabled: !state.preferences.soundEnabled })
        }
        onCycleTheme={handleCycleTheme}
        onRestart={resetSession}
        onCopy={handleCopyCode}
        onOpenGuide={() => setIsOnboardingOpen(true)}
      />

      <OnboardingTour
        isOpen={isOnboardingOpen}
        onClose={handleCloseOnboarding}
      />
    </div>
  );
}

export default App;
