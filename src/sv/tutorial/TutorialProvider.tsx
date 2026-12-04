import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuth } from "../../context/AuthContext";
import { IntroModal } from "./IntroModal";
import { TourOverlay } from "./TourOverlay";
import { TOUR_STEPS, chaptersFor, type ChapterId } from "./tutorialContent";

type Phase = "idle" | "intro" | "tour";

interface TutorialContextValue {
  phase: Phase;
  /** True while the tutorial is open or about to open, so other pop-ups wait for it. */
  blocking: boolean;
  startIntro: () => void;
  /** Starts the tour at the first step of a topic, or from the beginning. */
  startTour: (chapter?: ChapterId) => void;
  chapters: ReturnType<typeof chaptersFor>;
}

const TutorialContext = createContext<TutorialContextValue | null>(null);

export function useTutorial(): TutorialContextValue {
  const ctx = useContext(TutorialContext);
  if (!ctx) throw new Error("useTutorial must be used inside <TutorialProvider>");
  return ctx;
}

const AUTO_START_DELAY_MS = 700;
const chapters = chaptersFor(TOUR_STEPS);

/**
 * Runs the welcome tutorial. It opens by itself once for a person who has not seen it (new accounts, and everyone who
 * already had one when it shipped), and afterwards only when they start it from the Tutorial page. Finishing it and
 * leaving it part-way both count as seen.
 */
export function TutorialProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, markTutorialSeen } = useAuth();
  const [phase, setPhase] = useState<Phase>("idle");
  const [index, setIndex] = useState(0);

  // Strictly false: a session saved before this existed has no flag yet and must not be shown the tutorial by mistake.
  const unseen = isAuthenticated && user?.tutorial_seen === false;
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!unseen || autoStarted.current || phase !== "idle") return;
    const t = window.setTimeout(() => {
      autoStarted.current = true;
      setPhase("intro");
    }, AUTO_START_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [unseen, phase]);

  const close = useCallback(() => {
    setPhase("idle");
    if (user?.tutorial_seen === false) void markTutorialSeen();
  }, [user?.tutorial_seen, markTutorialSeen]);

  const startIntro = useCallback(() => setPhase("intro"), []);
  const startTour = useCallback((chapter?: ChapterId) => {
    const first = chapter ? TOUR_STEPS.findIndex((s) => s.chapter === chapter) : 0;
    setIndex(Math.max(0, first));
    setPhase("tour");
  }, []);

  const value = useMemo<TutorialContextValue>(
    () => ({ phase, blocking: phase !== "idle" || unseen, startIntro, startTour, chapters }),
    [phase, unseen, startIntro, startTour],
  );

  return (
    <TutorialContext.Provider value={value}>
      {children}
      {phase === "intro" && <IntroModal onExit={close} onStartTour={() => startTour()} />}
      {phase === "tour" && <TourOverlay steps={TOUR_STEPS} index={index} setIndex={setIndex} onExit={close} onFinish={close} />}
    </TutorialContext.Provider>
  );
}
