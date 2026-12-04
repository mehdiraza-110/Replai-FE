import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button, Modal } from "../ui";
import { INTRO_SLIDES } from "./tutorialContent";
import { Scene } from "./Scenes";

interface Props {
  /** Leave the tutorial (also what Escape and clicking outside do). */
  onExit: () => void;
  /** Move on to the guided tour. */
  onStartTour: () => void;
}

/** The first thing a new user sees: four short slides on what SendVybe does, then the guided tour. */
export function IntroModal({ onExit, onStartTour }: Props) {
  const [i, setI] = useState(0);
  const slide = INTRO_SLIDES[i];
  const last = i === INTRO_SLIDES.length - 1;

  return (
    <Modal open title={slide.title} onClose={onExit} closable className="sv-tut-modal">
      <Scene key={slide.id} id={slide.id} />
      <div>
        <p className="sv-hint">Welcome · {i + 1} of {INTRO_SLIDES.length}</p>
        <p className="sv-tut-body" aria-live="polite">{slide.body}</p>
      </div>

      <div className="sv-tut-foot">
        <Button onClick={onExit}>Skip tutorial</Button>
        <div className="sv-tut-dots" aria-hidden>
          {INTRO_SLIDES.map((s, n) => <span key={s.id} className={n === i ? "is-on" : undefined} />)}
        </div>
        <div className="sv-tut-foot-actions">
          {i > 0 ? <Button icon={ArrowLeft} onClick={() => setI(i - 1)}>Back</Button> : null}
          <Button variant="primary" autoFocus onClick={() => (last ? onStartTour() : setI(i + 1))}>
            {last ? "Start the tour" : "Next"} <ArrowRight className="sv-icon" aria-hidden />
          </Button>
        </div>
      </div>
    </Modal>
  );
}
