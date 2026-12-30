import { useEffect, useState } from "react";
import { callingApi, type CallAgent, type CallAgentInput } from "../../api/calling";
import { Button, Field, Modal } from "../../ui";
import { errorText } from "../cold-email/shared";

const EMPTY: CallAgentInput = { name: "", companyName: "", industry: "", openingMessage: "", prompt: "" };

/** Creates a call agent, or edits `agent`. */
export function AgentModal({ open, agent, onClose, onSaved }: { open: boolean; agent: CallAgent | null; onClose: () => void; onSaved: (saved: CallAgent) => void }) {
  const [form, setForm] = useState<CallAgentInput>(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(agent ? { name: agent.name, companyName: agent.companyName, industry: agent.industry, openingMessage: agent.openingMessage, prompt: agent.prompt } : EMPTY);
  }, [open, agent]);

  const set = (key: keyof CallAgentInput) => (event: { target: { value: string } }) => setForm((current) => ({ ...current, [key]: event.target.value }));
  // Existing agents may have no company or industry; a new one needs both.
  const complete = form.name.trim() && (agent || (form.companyName.trim() && form.industry.trim())) && form.prompt.trim().length >= 20;

  async function save() {
    setBusy(true);
    setError("");
    try {
      onSaved(agent ? await callingApi.updateAgent(agent.id, form) : await callingApi.createAgent(form));
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} wide title={agent ? "Edit call agent" : "New call agent"} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!complete || busy} onClick={() => void save()}>{busy ? "Saving…" : "Save agent"}</Button></>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {error ? <p className="sv-banner is-error" role="alert" style={{ margin: 0 }}>{error}</p> : null}
        <Field label="Agent name" htmlFor="agent-name"><input id="agent-name" className="sv-input" placeholder="e.g. Sam" value={form.name} maxLength={200} onChange={set("name")} /></Field>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Your company" htmlFor="agent-company"><input id="agent-company" className="sv-input" value={form.companyName} maxLength={200} onChange={set("companyName")} /></Field>
          <Field label="Your industry" htmlFor="agent-industry"><input id="agent-industry" className="sv-input" value={form.industry} maxLength={200} onChange={set("industry")} /></Field>
        </div>
        <Field label="Opening line" htmlFor="agent-opening"><input id="agent-opening" className="sv-input" placeholder="Hi, this is Sam calling from Acme." value={form.openingMessage} maxLength={300} onChange={set("openingMessage")} /></Field>
        <Field label="Prompt (call instructions)" htmlFor="agent-prompt">
          <textarea id="agent-prompt" className="sv-input" rows={16} style={{ height: "auto", padding: 10, resize: "vertical" }} maxLength={20000} value={form.prompt} onChange={set("prompt")}
            placeholder="Who you are calling, why, what to ask, how to handle objections, and what counts as a good outcome." />
        </Field>
        <p className="sv-hint" style={{ margin: 0 }}>Use {"{{lead.first_name}}"} to greet each person by name.{agent ? " Saved changes apply to every campaign that uses this agent, from the next call." : ""}</p>
      </div>
    </Modal>
  );
}
