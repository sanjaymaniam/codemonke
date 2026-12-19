import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';

interface StoryBeat {
  emoji: string;
  line: string;
  sub: string;
}

const STORY_BEATS: StoryBeat[] = [
  {
    emoji: '🐒',
    line: 'monke like typing code.',
    sub: 'click clack make happy brain chemical.',
  },
  {
    emoji: '🤖',
    line: 'ai come. monke stop writing code.',
    sub: 'hands leave keyboard. brain go smooth.',
  },
  {
    emoji: '✋',
    line: 'monke miss tactile feeling and hand involvement.',
    sub: 'pressing tab-tab-tab just no feel the same.',
  },
  {
    emoji: '🍺',
    line: 'now with codemonke, grab beer and type away.',
    sub: 'real runnable Go programs. pure finger flow.',
  },
  {
    emoji: '🧠',
    line: 'sometimes monke want make brain big.',
    sub: 'so monke test memory in test mode.',
  },
];

interface TourStep {
  id: string;
  target: string;
  emoji: string;
  kicker: string;
  title: string;
  body: string;
  tip?: string;
  preferredSide: 'top' | 'bottom';
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'canvas',
    target: 'code-canvas',
    emoji: '🎨',
    kicker: 'the stage',
    title: 'paint the code into color',
    body: 'Start typing over the dim ghost Go code and watch it light up line by line. Every drill is a complete, runnable Go by Example program with plain-English // comments above each line.',
    tip: 'no clicking required — just start typing',
    preferredSide: 'bottom',
  },
  {
    id: 'packs',
    target: 'groove-picker',
    emoji: '🍌',
    kicker: 'packs & progress',
    title: 'pick your banana pack',
    body: '55 drills across 8 packs — from Basics and Slices up to Goroutines, Channels, and Stdlib. Dots in the middle show your progress and let you jump straight to any drill.',
    tip: 'shortcut: press Esc to open packs',
    preferredSide: 'bottom',
  },
  {
    id: 'test-mode',
    target: 'mode-toggle',
    emoji: '🧠',
    kicker: 'big brain mode',
    title: 'test memory in Test mode',
    body: 'Flip to Test to hide the untyped code and rebuild it using only the // comments as your blueprint. Blank out? Use Hint word, Hint line, or Peek — zero penalty, zero judgment.',
    tip: 'great after finishing a drill once in Practice',
    preferredSide: 'bottom',
  },
  {
    id: 'toggles',
    target: 'typing-toggles',
    emoji: '✨',
    kicker: 'feel & flow',
    title: 'soft vs strict & ghost-fade',
    body: 'Soft lets you keep flowing past typos; Strict gives a gentle shake until you hit the right key. Ghost-Fade slowly dims Go idioms you master (pause 1.2s and they peek back).',
    tip: 'keep Soft + Ghost-Fade ON for max chill vibes',
    preferredSide: 'bottom',
  },
  {
    id: 'bottom-tools',
    target: 'bottom-tools',
    emoji: '🔊',
    kicker: 'monke toolkit',
    title: 'curiosity, sound & playground',
    body: 'Toggle mechanical key-thock Sound, cycle color themes, restart fast, or Copy the full program straight into the Go Playground. Click dotted-underlined idioms (or press ?) for quick 2-sentence notes.',
    tip: 'shortcuts: ? curiosity · tab+enter restart',
    preferredSide: 'top',
  },
];

// Total steps: 0 = story, 1..TOUR_STEPS.length = spotlight, TOUR_STEPS.length + 1 = finale
const TOTAL_SPOTLIGHT = TOUR_STEPS.length;
const FINALE_STEP = TOTAL_SPOTLIGHT + 1;

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface OnboardingTourProps {
  isOpen: boolean;
  onClose: () => void;
}

export function OnboardingTour({ isOpen, onClose }: OnboardingTourProps) {
  const [step, setStep] = useState(0);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [cardSize, setCardSize] = useState({ width: 380, height: 220 });
  const cardRef = useRef<HTMLDivElement>(null);

  // Reset to step 0 whenever reopened
  useEffect(() => {
    if (isOpen) {
      setStep(0);
      setTargetRect(null);
    }
  }, [isOpen]);

  const activeTourStep =
    step >= 1 && step <= TOTAL_SPOTLIGHT ? TOUR_STEPS[step - 1] : null;

  const measureTarget = useCallback(() => {
    if (!activeTourStep) {
      setTargetRect(null);
      return;
    }
    const el = document.querySelector(`[data-tour="${activeTourStep.target}"]`);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = activeTourStep.target === 'code-canvas' ? 14 : 8;
    setTargetRect({
      top: Math.max(8, r.top - pad),
      left: Math.max(8, r.left - pad),
      width: Math.min(window.innerWidth - 16, r.width + pad * 2),
      height: Math.min(window.innerHeight - 16, r.height + pad * 2),
    });
  }, [activeTourStep]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    measureTarget();
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [isOpen, measureTarget]);

  useLayoutEffect(() => {
    if (!cardRef.current) return;
    const r = cardRef.current.getBoundingClientRect();
    setCardSize({ width: r.width, height: r.height });
  }, [step, isOpen]);

  const handleNext = useCallback(() => {
    if (step >= FINALE_STEP) {
      onClose();
    } else {
      setStep((s) => s + 1);
    }
  }, [step, onClose]);

  const handlePrev = useCallback(() => {
    setStep((s) => Math.max(0, s - 1));
  }, []);

  // Intercept keyboard while tour is open
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onClose, handleNext, handlePrev]);

  if (!isOpen) return null;

  // Compute safe floating tooltip position for spotlight steps
  const getTooltipStyle = (): React.CSSProperties => {
    if (!targetRect || !activeTourStep) {
      return {};
    }
    const margin = 16;
    const gap = 14;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = Math.min(cardSize.width || 380, vw - margin * 2);
    const h = cardSize.height || 220;

    // Prefer requested side, flip if not enough room
    let top: number;
    const spaceBelow = vh - (targetRect.top + targetRect.height) - margin;
    const spaceAbove = targetRect.top - margin;

    if (activeTourStep.preferredSide === 'bottom') {
      top =
        spaceBelow >= h + gap || spaceBelow >= spaceAbove
          ? targetRect.top + targetRect.height + gap
          : targetRect.top - h - gap;
    } else {
      top =
        spaceAbove >= h + gap || spaceAbove >= spaceBelow
          ? targetRect.top - h - gap
          : targetRect.top + targetRect.height + gap;
    }

    // Clamp vertically inside viewport
    top = Math.max(margin, Math.min(top, vh - h - margin));

    // Align horizontally centered on target, clamped to viewport
    const targetCenterX = targetRect.left + targetRect.width / 2;
    let left = targetCenterX - w / 2;
    left = Math.max(margin, Math.min(left, vw - w - margin));

    return {
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      width: `${Math.round(w)}px`,
    };
  };

  // --- ACT 1: Monke Manifesto (Step 0) ---
  if (step === 0) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Welcome to codemonke"
      >
        {/* Dim backdrop */}
        <div
          className="fixed inset-0 bg-[#0d0e14]/80 backdrop-blur-[3px] transition-opacity"
          onClick={onClose}
        />

        <div className="relative w-full max-w-[560px] rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-2xl p-6 sm:p-8 animate-popover">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
            aria-label="Skip onboarding"
            title="Skip (Esc)"
          >
            <X size={16} />
          </button>

          <div className="inline-flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-wider text-[var(--accent)] bg-[var(--accent-soft)] border border-[var(--accent)]/25 rounded-full px-3 py-1 mb-4">
            <span aria-hidden="true">🐒</span>
            <span>field manual · first time here</span>
          </div>

          <h1 className="font-mono text-[24px] sm:text-[26px] font-semibold tracking-tight text-[var(--text)] leading-tight">
            return to go monke
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[var(--text-muted)]">
            a tiny story before you start clacking keys.
          </p>

          <div className="mt-6 space-y-2.5">
            {STORY_BEATS.map((beat, idx) => (
              <div
                key={beat.line}
                className="onboarding-beat flex items-start gap-3.5 rounded-xl bg-[var(--surface)]/80 border border-[var(--border)] px-3.5 py-2.5"
                style={{ animationDelay: `${idx * 90}ms` }}
              >
                <span
                  aria-hidden="true"
                  className="text-[20px] leading-none mt-0.5 shrink-0 select-none"
                >
                  {beat.emoji}
                </span>
                <div className="min-w-0">
                  <div className="font-mono text-[13.5px] font-medium text-[var(--text)]">
                    {beat.line}
                  </div>
                  <div className="text-[12px] text-[var(--text-dim)] mt-0.5">
                    {beat.sub}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="font-mono text-[12.5px] text-[var(--text-dim)] hover:text-[var(--text)] transition-colors px-2 py-1.5"
            >
              skip, i already monke
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent)] text-[#16161e] font-mono text-[13px] font-semibold hover:opacity-90 transition-opacity shadow-lg"
            >
              <span>show monke around</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- ACT 3: Finale (Last Step) ---
  if (step === FINALE_STEP) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Ready to start typing"
      >
        <div
          className="fixed inset-0 bg-[#0d0e14]/80 backdrop-blur-[3px]"
          onClick={onClose}
        />

        <div className="relative w-full max-w-[460px] rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-2xl p-7 text-center animate-popover">
          <div className="text-[38px] leading-none mb-4 select-none" aria-hidden="true">
            🍺 <span className="text-[28px] opacity-60 align-middle">+</span> 🍌
          </div>

          <h2 className="font-mono text-[22px] font-semibold tracking-tight text-[var(--text)]">
            ooh ooh aah aah. ready.
          </h2>
          <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--text-muted)]">
            Grab your drink, hit any key, and paint some real Go into color.
            You can replay this guide anytime from the{' '}
            <span className="font-mono text-[var(--text)]">Guide</span> button in the bottom bar.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] text-[var(--text-dim)]">
            <span className="px-2 py-1 rounded-md bg-[var(--surface)] border border-[var(--border)]">
              <strong className="text-[var(--text)]">esc</strong> packs
            </span>
            <span className="px-2 py-1 rounded-md bg-[var(--surface)] border border-[var(--border)]">
              <strong className="text-[var(--text)]">?</strong> curiosity
            </span>
            <span className="px-2 py-1 rounded-md bg-[var(--surface)] border border-[var(--border)]">
              <strong className="text-[var(--text)]">tab+enter</strong> restart
            </span>
          </div>

          <div className="mt-7 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handlePrev}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] font-mono text-[12.5px] transition-colors"
            >
              <ArrowLeft size={14} />
              <span>back</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[var(--accent)] text-[#16161e] font-mono text-[13px] font-semibold hover:opacity-90 transition-opacity shadow-lg"
            >
              <span>start typing</span>
              <span aria-hidden="true">🍌</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- ACT 2: Interactive Spotlight Tour ---
  const tourIndex = step - 1;
  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={activeTourStep?.title ?? 'App tour'}
    >
      {/* Click outside skips */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Spotlight cutout ring */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="fixed rounded-xl pointer-events-none transition-all duration-300 ease-out"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            boxShadow: '0 0 0 9999px rgba(13, 14, 20, 0.72), 0 0 0 2px var(--accent)',
          }}
        />
      )}

      {/* Floating Tour Card */}
      {activeTourStep && (
        <div
          ref={cardRef}
          key={activeTourStep.id}
          style={getTooltipStyle()}
          onClick={(e) => e.stopPropagation()}
          className="fixed z-10 w-[380px] max-w-[calc(100vw-32px)] rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-2xl p-5 animate-popover"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
              <span aria-hidden="true" className="text-[14px]">
                {activeTourStep.emoji}
              </span>
              <span>
                {tourIndex + 1}/{TOTAL_SPOTLIGHT} · {activeTourStep.kicker}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
              aria-label="Close tour"
              title="Skip (Esc)"
            >
              <X size={14} />
            </button>
          </div>

          <h3 className="mt-2 font-mono text-[16px] font-semibold text-[var(--text)] tracking-tight">
            {activeTourStep.title}
          </h3>

          <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-muted)]">
            {activeTourStep.body}
          </p>

          {activeTourStep.tip && (
            <div className="mt-3 font-mono text-[11.5px] text-[var(--text-dim)] bg-[var(--surface)] border border-[var(--border)] rounded-lg px-2.5 py-1.5">
              {activeTourStep.tip}
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
            {/* Progress dots */}
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {TOUR_STEPS.map((s, idx) => (
                <span
                  key={s.id}
                  className={`h-1.5 rounded-full transition-all duration-200 ${
                    idx === tourIndex
                      ? 'w-4 bg-[var(--accent)]'
                      : idx < tourIndex
                        ? 'w-1.5 bg-[var(--dot-done)]'
                        : 'w-1.5 bg-[var(--dot-pending)]'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-mono text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
              >
                <ArrowLeft size={13} />
                <span>back</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[#16161e] text-[12px] font-mono font-semibold hover:opacity-90 transition-opacity"
              >
                <span>{tourIndex === TOTAL_SPOTLIGHT - 1 ? 'finish' : 'next'}</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
