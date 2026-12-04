import { ArrowRight, Play, Sparkles } from "lucide-react";
import { Button, PageHeader } from "../../ui";
import { useSvTitle } from "../../layout/chrome";
import { useTutorial } from "../../tutorial/TutorialProvider";

/** Where to start the tutorial again, or jump to one topic. It never opens by itself here. */
export function TutorialPage() {
  useSvTitle([{ label: "Tutorial" }]);
  const { startIntro, startTour, chapters } = useTutorial();
  const total = chapters.reduce((n, c) => n + c.steps.length, 0);

  return (
    <div className="sv-page">
      <PageHeader title="Learn your way around" subtitle="A short introduction to what SendVybe does, then a guided tour that points at the real buttons. Replay either one whenever you like." />

      <div className="sv-tut-page-grid">
        <section className="sv-card sv-tut-panel" aria-labelledby="tut-intro">
          <Sparkles className="sv-icon" aria-hidden />
          <h2 id="tut-intro" className="sv-set-title">The introduction</h2>
          <p className="sv-tut-muted">Four short slides on what SendVybe does and how you can use it. About a minute.</p>
          <div><Button icon={Play} onClick={startIntro}>Watch the introduction</Button></div>
        </section>

        <section className="sv-card sv-tut-panel" aria-labelledby="tut-tour">
          <ArrowRight className="sv-icon" aria-hidden />
          <h2 id="tut-tour" className="sv-set-title">The guided tour</h2>
          <p className="sv-tut-muted">{total} steps through the app, each one highlighted on the page.</p>
          <div><Button variant="primary" onClick={() => startTour()}>Start the tour</Button></div>
        </section>
      </div>

      <section aria-labelledby="tut-topics" className="sv-tut-topics">
        <h2 id="tut-topics" className="sv-set-title">Or start from one topic</h2>
        <ul className="sv-tut-page-grid">
          {chapters.map((c) => (
            <li key={c.id}>
              <button type="button" className="sv-card sv-tut-topic" onClick={() => startTour(c.id)}>
                <strong>{c.title}</strong>
                <span className="sv-tut-muted">{c.summary}</span>
                <span className="sv-hint">{c.steps.length} {c.steps.length === 1 ? "step" : "steps"}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
