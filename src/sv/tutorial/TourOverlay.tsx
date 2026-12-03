import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { svPath } from "../nav";
import { CHAPTERS, type TourStep } from "./tutorialContent";
import { placeCard, type Box } from "./placeCard";

interface Props {
  steps: TourStep[];
  index: number;
  setIndex: (i: number) => void;
  /** Leave the tour part-way (Escape, the close button, "Exit tour"). */
  onExit: () => void;
  /** Reach the end. */
  onFinish: () => void;
}

const PAD = 6; // space between the highlighted element and the edge of the highlight
const CARD_W = 360;
const sameBox = (a: Box | null, b: Box) => !!a && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;

/**
 * The guided tour: dims the page, lights up the element a step is about, and shows a small card beside it.
 * The page behind is not clickable while it runs, so the tour cannot be knocked off course; Exit is always there.
 * If a step's element is not on the page (a collapsed sidebar group, or a page still loading) the step is shown
 * centered instead of being skipped, so its text is never lost.
 */
export function TourOverlay({ steps, index, setIndex, onExit, onFinish }: Props) {
  const step = steps[index];
  const last = index === steps.length - 1;
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Open the page the step belongs to.
  useEffect(() => {
    // svPath adds the leading slash itself; a doubled one ("//dashboard") reads as an external URL and the router throws.
    const to = step.route ? svPath(step.route.replace(/^\/+/, "")) : null;
    if (to && !pathname.startsWith(to)) navigate(to);
    // Only when the step changes: navigating moves `pathname`, which must not re-run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.id]);

  // Find the element (it may still be loading) and keep its box up to date while the page scrolls or resizes.
  const [box, setBox] = useState<Box | null>(null);
  const [searching, setSearching] = useState(true);
  useEffect(() => {
    setBox(null);
    setSearching(true);
    const started = Date.now();
    let scrolled = false;
    const measure = () => {
      const el = document.querySelector<HTMLElement>(step.target);
      const r = el?.getBoundingClientRect();
      if (el && r && r.width > 0 && r.height > 0) {
        if (!scrolled) {
          scrolled = true;
          el.scrollIntoView({ block: "center", inline: "nearest", behavior: reduced ? "auto" : "smooth" });
        }
        const next = { top: r.top, left: r.left, width: r.width, height: r.height };
        setBox((prev) => (sameBox(prev, next) ? prev : next));
        setSearching(false);
      } else {
        setBox(null);
        if (Date.now() - started > 3000) setSearching(false);
      }
    };
    measure();
    const timer = window.setInterval(measure, 120);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step.id, step.target, reduced]);

  // Measure the card so it can be placed without running off screen.
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardH, setCardH] = useState(200);
  useLayoutEffect(() => {
    if (cardRef.current) setCardH(cardRef.current.offsetHeight);
  }, [step.id, searching, box === null]);

  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!searching) nextRef.current?.focus({ preventScroll: true });
  }, [step.id, searching]);

  const next = () => (last ? onFinish() : setIndex(index + 1));
  const back = () => index > 0 && setIndex(index - 1);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const docked = vw < 640; // on a phone the card sits along the bottom edge
  const cardW = Math.min(CARD_W, vw - 24);
  const pos = placeCard(box, { w: cardW, h: cardH }, step.placement, vw, vh);
  const chapter = CHAPTERS.find((c) => c.id === step.chapter)?.title;
  const move = reduced ? "none" : "top 220ms ease-out, left 220ms ease-out, width 220ms ease-out, height 220ms ease-out";

  return (
    <div className="sv-tut-tour" data-tutorial-tour>
      {/* Absorbs clicks so the page behind cannot be used mid-tour. */}
      <div className="sv-tut-block" aria-hidden />

      {box ? (
        <div
          aria-hidden
          className="sv-tut-spot"
          style={{ top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2, transition: move }}
        />
      ) : (
        <div aria-hidden className="sv-tut-dim" />
      )}

      {!searching && (
        <div
          ref={cardRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-title"
          aria-describedby="tour-body"
          className="sv-tut-card-pop"
          style={docked ? { left: 12, right: 12, bottom: 12 } : { top: pos.top, left: pos.left, width: cardW, transition: move }}
        >
          <div className="sv-tut-card-head">
            <p className="sv-hint">{chapter}</p>
            <button type="button" className="sv-modal-close" onClick={onExit} aria-label="Exit the tour">
              <X className="sv-icon" aria-hidden />
            </button>
          </div>
          <div>
            <h2 id="tour-title" className="sv-set-title">{step.title}</h2>
            <p id="tour-body" className="sv-tut-body">{step.body}</p>
          </div>

          <div className="sv-tut-foot">
            <p className="sv-hint" aria-live="polite">Step {index + 1} of {steps.length}</p>
            <div className="sv-tut-foot-actions">
              <button type="button" className="sv-btn is-sm" onClick={onExit}>Exit tour</button>
              {index > 0 ? (
                <button type="button" className="sv-btn is-sm" onClick={back} aria-label="Previous step">
                  <ArrowLeft className="sv-icon" aria-hidden />
                </button>
              ) : null}
              <button ref={nextRef} type="button" className="sv-btn is-sm is-primary" onClick={next}>
                {last ? "Finish" : "Next"} {!last && <ArrowRight className="sv-icon" aria-hidden />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
