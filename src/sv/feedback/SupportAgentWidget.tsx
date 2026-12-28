import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, ChevronRight, Loader2, Send, Sparkles, UserRound, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ApiRequestError } from "../../services/api";
import { supportAgentApi, type SupportChatMessage } from "../api/feedback";
import { svPath } from "../nav";
import { useDraggableFab } from "./useDraggableFab";
import { SUPPORT_TOPICS, type SupportIssue, type SupportTopic } from "./supportTopics";

type View = "topics" | "issues" | "answer" | "solved" | "chat";
interface ChatItem extends SupportChatMessage { ticketNumber?: number }

const GREETING = "Hi, I'm the AI Support Agent. Tell me what is going wrong and I will try to fix it. If I can't, I will create a support ticket for you.";

/** The floating "AI Support" button and its chat drawer: guided options first, then the AI, then a ticket if it can't help. */
export function SupportAgentWidget() {
  const fab = useDraggableFab("sv-fab-ai-support");
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("topics");
  const [topic, setTopic] = useState<SupportTopic | null>(null);
  const [issue, setIssue] = useState<SupportIssue | null>(null);
  const [items, setItems] = useState<ChatItem[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [available, setAvailable] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    let live = true;
    supportAgentApi.config().then((c) => live && setAvailable(c.available)).catch(() => undefined);
    return () => { live = false; };
  }, [isAuthenticated]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [items, busy, view]);

  // Only signed-in people can use it.
  if (!isAuthenticated) return null;

  const ticketMade = items.some((m) => m.ticketNumber);
  const topicLabel = topic ? `${topic.label}${issue ? `: ${issue.label}` : ""}` : undefined;

  function restart() {
    setView("topics"); setTopic(null); setIssue(null); setItems([]); setDraft(""); setFailed(false); setBusy(false);
  }

  function startChat(seed?: string) {
    setView("chat");
    if (seed) setItems([{ role: "user", content: seed }]);
    if (seed) void send(seed, []);
  }

  async function send(text: string, history: ChatItem[] = items, escalate = false) {
    const content = text.trim();
    if ((!content && !escalate) || busy) return;
    const next: ChatItem[] = content && !(history.length === 0 && items[0]?.content === content) ? [...history, { role: "user", content }] : [...history];
    if (content) setItems(next);
    setDraft("");
    setFailed(false);
    setBusy(true);
    const messages = next.length ? next : [{ role: "user" as const, content: "I need help from the support team." }];
    try {
      const data = await supportAgentApi.chat({ messages: messages.map(({ role, content: c }) => ({ role, content: c })), topic: topicLabel, pageUrl: window.location.href, escalate });
      setItems((cur) => [...cur, { role: "assistant", content: data.reply, ticketNumber: data.ticket?.ticketNumber }]);
      if (data.ticket) { window.dispatchEvent(new Event("feedback-submitted")); window.dispatchEvent(new Event("feedback-unread-changed")); }
    } catch (e) {
      setFailed(true);
      setItems((cur) => [...cur, { role: "assistant", content: e instanceof ApiRequestError || e instanceof Error ? e.message : "Something went wrong. Please try again." }]);
    } finally { setBusy(false); }
  }

  const title = view === "chat" ? "AI Support" : "How can we help?";
  const canGoBack = view === "issues" || view === "answer" || (view === "chat" && !ticketMade && items.length === 0);

  function back() {
    if (view === "answer") setView("issues");
    else { setView("topics"); setTopic(null); setIssue(null); }
  }

  return (
    <>
      {!open ? (
        <button ref={fab.ref} type="button" className="sv-fb-fab sv-ai-fab" style={fab.style} {...fab.handlers} onClick={fab.guardClick(() => setOpen(true))} aria-label="Open AI Support chat (drag to move)">
          <Sparkles className="sv-icon" aria-hidden />
          AI Support
        </button>
      ) : null}

      {open ? (
        <aside className="sv-ai-drawer" role="dialog" aria-label="AI Support">
          <header className="sv-ai-head">
            {canGoBack ? <button type="button" className="sv-ai-icon" onClick={back} aria-label="Back"><ArrowLeft className="sv-icon" aria-hidden /></button> : <Sparkles className="sv-icon" aria-hidden />}
            <strong>{title}</strong>
            <button type="button" className="sv-ai-icon sv-ai-close" onClick={() => setOpen(false)} aria-label="Close AI Support"><X className="sv-icon" aria-hidden /></button>
          </header>

          <div className="sv-ai-body">
            {view === "topics" ? (
              <>
                <p className="sv-ai-bot">Choose what you need help with.</p>
                <div className="sv-fb-choices">
                  {SUPPORT_TOPICS.map((t) => (
                    <button key={t.id} type="button" className="sv-fb-choice" onClick={() => { setTopic(t); if (t.issues.length) setView("issues"); else startChat(); }}>
                      <t.icon className="sv-icon" aria-hidden /><span><strong>{t.label}</strong><em>{t.hint}</em></span>
                      <ChevronRight className="sv-icon sv-ai-chev" aria-hidden />
                    </button>
                  ))}
                </div>
              </>
            ) : null}

            {view === "issues" && topic ? (
              <>
                <p className="sv-ai-bot">{topic.label}: what is the problem?</p>
                <div className="sv-fb-choices">
                  {topic.issues.map((i) => (
                    <button key={i.id} type="button" className="sv-fb-choice" onClick={() => { setIssue(i); setView("answer"); }}><span><strong>{i.label}</strong></span><ChevronRight className="sv-icon sv-ai-chev" aria-hidden /></button>
                  ))}
                  <button type="button" className="sv-fb-choice" onClick={() => startChat()}><span><strong>Something else</strong><em>Chat with the AI assistant</em></span><ChevronRight className="sv-icon sv-ai-chev" aria-hidden /></button>
                </div>
              </>
            ) : null}

            {view === "answer" && issue ? (
              <>
                <div className="sv-ai-bot">{issue.answer.map((p, n) => <p key={n}>{p}</p>)}</div>
                <p className="sv-ai-bot"><strong>Did this solve your problem?</strong></p>
                <div className="sv-ai-actions">
                  <button type="button" className="sv-btn" onClick={() => setView("solved")}>Yes, solved</button>
                  <button type="button" className="sv-btn is-primary" onClick={() => startChat()}>No, I still need help</button>
                </div>
              </>
            ) : null}

            {view === "solved" ? (
              <>
                <p className="sv-fb-rec"><CheckCircle2 className="sv-icon" aria-hidden />Glad that helped!</p>
                <div className="sv-ai-actions"><button type="button" className="sv-btn" onClick={restart}>Ask something else</button><button type="button" className="sv-btn is-primary" onClick={() => setOpen(false)}>Close</button></div>
              </>
            ) : null}

            {view === "chat" ? (
              <>
                <p className="sv-ai-bot">{GREETING}</p>
                {items.map((m, n) => (
                  <div key={n} className={m.role === "user" ? "sv-ai-user" : "sv-ai-bot"}>
                    {m.content}
                    {m.ticketNumber ? (
                      <div className="sv-ai-ticket"><CheckCircle2 className="sv-icon" aria-hidden /><span>Support ticket #{m.ticketNumber} created. <Link to={svPath("my-tickets")} onClick={() => setOpen(false)}>View my tickets</Link></span></div>
                    ) : null}
                  </div>
                ))}
                {busy ? <p className="sv-ai-bot sv-fb-rec"><Loader2 className="sv-icon sv-fb-spin" aria-hidden />Thinking…</p> : null}
                {failed && !busy && !ticketMade ? <button type="button" className="sv-btn is-primary" onClick={() => void send("", items, true)}>Create a support ticket</button> : null}
                {!available && !items.length ? <p className="sv-hint">The AI assistant is offline right now. You can still ask the team for help.</p> : null}
              </>
            ) : null}
            <div ref={endRef} />
          </div>

          {view === "chat" ? (
            ticketMade ? (
              <footer className="sv-ai-foot"><button type="button" className="sv-btn" onClick={restart}>Start a new chat</button></footer>
            ) : (
              <footer className="sv-ai-foot">
                <form className="sv-ai-form" onSubmit={(e) => { e.preventDefault(); void send(draft); }}>
                  <textarea className="sv-textarea" rows={2} value={draft} maxLength={2000} placeholder="Describe your problem…" aria-label="Your message" disabled={busy}
                    onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(draft); } }} />
                  <button type="submit" className="sv-btn is-primary" disabled={busy || !draft.trim()} aria-label="Send"><Send className="sv-icon" aria-hidden /></button>
                </form>
                <button type="button" className="sv-ai-human" disabled={busy} onClick={() => void send("", items, true)}><UserRound className="sv-icon" aria-hidden />Talk to a person (create a ticket)</button>
              </footer>
            )
          ) : null}
        </aside>
      ) : null}
    </>
  );
}
