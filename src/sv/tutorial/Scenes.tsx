import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, FileText, Inbox, Mail, MessageSquare, Sparkles } from "lucide-react";
import type { SceneId } from "./tutorialContent";

// Four small animated illustrations for the introduction. They use invented example data (no real names) and play as
// one loop each. With "reduce motion" on, they show their finished state and hold still.

const LOOP = 8; // seconds

/** An element that appears at `at` seconds into the loop and stays until the loop restarts. */
function Appear({ at, className, children }: { at: number; className?: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: [0, 0, 1, 1, 0], y: [8, 8, 0, 0, 0] }}
      transition={{ duration: LOOP, times: [0, at / LOOP, (at + 0.45) / LOOP, 0.94, 1], repeat: Infinity, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="img" aria-label={label} className="sv-tut-frame">
      <div className="sv-tut-frame-inner">{children}</div>
    </div>
  );
}

function Chip({ children, tone = "plain" }: { children: ReactNode; tone?: "accent" | "plain" }) {
  return <span className={`sv-tut-chip${tone === "accent" ? " is-accent" : ""}`}>{children}</span>;
}

function Line({ who, text }: { who: string; text: string }) {
  return (
    <div className="sv-tut-line">
      <strong>{who}</strong>
      <span>{text}</span>
    </div>
  );
}

function Send() {
  const reduced = useReducedMotion();
  return (
    <Frame label="A campaign sends emails from a warmed-up inbox">
      <div className="sv-tut-row">
        <div className="sv-tut-pill">
          <Mail className="sv-icon" aria-hidden />
          <strong>Spring outreach</strong>
          <motion.span
            className="sv-tut-dot"
            animate={reduced ? undefined : { opacity: [1, 0.25, 1] }}
            transition={{ duration: 1.4, repeat: Infinity }}
            aria-hidden
          />
          <span className="sv-tut-muted">Sending</span>
        </div>
        <Appear at={0.8}><Chip tone="accent">Inbox warmed up</Chip></Appear>
      </div>
      <div className="sv-tut-stack">
        <Appear at={1.4}><Line who="Step 1" text="Intro email to 40 leads" /></Appear>
        <Appear at={2.4}><Line who="Step 2" text="Follow-up after 3 days" /></Appear>
        <Appear at={3.4}><Line who="Window" text="Mon to Fri, 9:00 to 17:00" /></Appear>
      </div>
    </Frame>
  );
}

function Reply() {
  return (
    <Frame label="A lead replies and the AI drafts an answer for review">
      <Appear at={0.2}>
        <div className="sv-tut-line">
          <Inbox className="sv-icon" aria-hidden />
          <strong>Priya</strong>
          <span>Sounds interesting. Can you share pricing?</span>
        </div>
      </Appear>
      <Appear at={1.4}>
        <div className="sv-tut-card">
          <p className="sv-tut-label">AI draft</p>
          <p className="sv-tut-text">Thanks Priya. Plans start at a flat monthly price, and I can send the details today.</p>
        </div>
      </Appear>
      <Appear at={2.8}><div className="sv-tut-row"><Chip tone="accent">Reviewed</Chip><span className="sv-tut-muted">Sent after your approval.</span></div></Appear>
    </Frame>
  );
}

function Leads() {
  return (
    <Frame label="A positive reply becomes a lead with a follow-up task">
      <Appear at={0.2}><Line who="Priya" text="Replied positively to Spring outreach." /></Appear>
      <div className="sv-tut-grid">
        <Appear at={1.2}>
          <div className="sv-tut-card">
            <p className="sv-tut-label">Lead</p>
            <p className="sv-tut-title">Priya</p>
            <p className="sv-tut-muted">Acme Co</p>
          </div>
        </Appear>
        <Appear at={2.2}>
          <div className="sv-tut-card">
            <p className="sv-tut-label">Task</p>
            <p className="sv-tut-title">Send pricing</p>
            <p className="sv-tut-muted">Due Fri</p>
          </div>
        </Appear>
        <Appear at={3.2}>
          <div className="sv-tut-card">
            <p className="sv-tut-label">Deal</p>
            <p className="sv-tut-title">New opportunity</p>
            <p className="sv-tut-muted">Qualified</p>
          </div>
        </Appear>
      </div>
    </Frame>
  );
}

function Ask() {
  return (
    <Frame label="A question and an answer from the AI">
      <Appear at={0.3} className="sv-tut-self-end">
        <div className="sv-tut-bubble is-user">
          <MessageSquare className="sv-icon" aria-hidden /> Write me a growth plan for Q3
        </div>
      </Appear>
      <Appear at={1.6}>
        <div className="sv-tut-bubble">
          <p>Here is a draft with three channels and a weekly plan.</p>
          <ul>
            <li>1. Cold email to your best-fit leads</li>
            <li>2. Follow-ups handled by the AI SDR</li>
            <li>3. A landing page built in Sites</li>
          </ul>
          <div className="sv-tut-row"><FileText className="sv-icon" aria-hidden /><Chip>Growth plan</Chip></div>
        </div>
      </Appear>
      <Appear at={3}><div className="sv-tut-row"><Sparkles className="sv-icon" aria-hidden /><Check className="sv-icon" aria-hidden /><span className="sv-tut-muted">Saved to your reports.</span></div></Appear>
    </Frame>
  );
}

export function Scene({ id }: { id: SceneId }) {
  return id === "send" ? <Send /> : id === "reply" ? <Reply /> : id === "leads" ? <Leads /> : <Ask />;
}
