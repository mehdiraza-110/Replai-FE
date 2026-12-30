import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { callingApi, type CallAgent, type CallingOverview, type CallingStatus } from "../../api/calling";
import { useSvTitle } from "../../layout/chrome";
import { Badge, Button, Card, Field, Modal, PageHeader, SkeletonCard } from "../../ui";
import { errorText } from "../cold-email/shared";
import { AgentModal } from "./AgentModal";
import { agentLabel, CallTotals, CampaignCalling } from "./CampaignCalling";

export function CallingSettings() {
  useSvTitle([{ label: "Calling" }]);
  const [overview, setOverview] = useState<CallingOverview | null>(null);
  const [status, setStatus] = useState<CallingStatus | null>(null);
  const [agents, setAgents] = useState<CallAgent[]>([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<CallAgent | null>(null);
  const [agentOpen, setAgentOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phone, setPhone] = useState({ number: "", label: "", accountSid: "", authToken: "" });
  const [phoneError, setPhoneError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setOverview(await callingApi.overview());
      const next = await callingApi.status();
      setStatus(next);
      if (next.enabled) setAgents(await callingApi.agents());
      setError("");
    } catch (caught) {
      setError(errorText(caught));
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  // The server pulls call results every minute, so refresh while calls can still change.
  const moving = overview?.campaigns.some((c) => c.callStatus === "live" || c.callStatus === "scheduled") ?? false;
  useEffect(() => {
    if (!moving) return undefined;
    const timer = window.setInterval(() => void callingApi.overview().then(setOverview).catch(() => undefined), 20000);
    return () => window.clearInterval(timer);
  }, [moving]);

  async function addPhone() {
    setBusy(true);
    setPhoneError("");
    try {
      setStatus(await callingApi.addPhone(phone));
      setPhoneOpen(false);
      setPhone({ number: "", label: "", accountSid: "", authToken: "" });
    } catch (caught) {
      setPhoneError(errorText(caught));
    } finally {
      setBusy(false);
    }
  }

  async function removePhone(id: number, number: string) {
    if (!window.confirm(`Remove ${number}? Campaigns cannot call from it afterwards.`)) return;
    try {
      setStatus(await callingApi.removePhone(id));
    } catch (caught) {
      setError(errorText(caught));
    }
  }

  return (
    <div className="sv-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <PageHeader title="Calling" subtitle="Call your campaign leads, and set what the AI agents say." />
      {error ? <p className="sv-banner is-error" role="alert" style={{ margin: 0 }}>{error}</p> : null}
      {!status && !error ? <SkeletonCard lines={4} /> : null}
      {status && !status.enabled ? <p className="sv-banner">Calling is not available on this server yet.</p> : null}
      {status?.enabled ? (
        <>
          {status.blockedReason ? <p className="sv-banner is-error" style={{ margin: 0 }}>{status.blockedReason}</p> : null}
          {overview ? <CallTotals totals={overview.totals} /> : null}
          {overview ? <CampaignCalling campaigns={overview.campaigns} agents={agents} onSaved={setOverview} onChanged={load} /> : null}
          <Card className="sv-pad">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div><h2 className="sv-set-title">Call agents</h2><p className="sv-set-desc">What the AI says on a call. Open an agent to read or change its prompt.</p></div>
              <Button icon={Plus} onClick={() => { setEditing(null); setAgentOpen(true); }}>New agent</Button>
            </div>
            {agents.map((a) => (
              <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: "1px solid var(--ds-border)" }}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  {agentLabel(a)}
                  <span className="sv-hint" style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.prompt.slice(0, 160) || "No prompt yet"}</span>
                </span>
                <Button size="sm" icon={Pencil} onClick={() => { setEditing(a); setAgentOpen(true); }}>Edit prompt</Button>
              </div>
            ))}
            {agents.length === 0 ? <p className="sv-hint">No agents yet.</p> : null}
          </Card>
          <Card className="sv-pad">
            <h2 className="sv-set-title">Minutes this month</h2>
            <p className="sv-set-desc">{Math.ceil(status.usedSeconds / 60).toLocaleString()} of {status.monthlyMinutes.toLocaleString()} minutes used.</p>
            <div className="sv-progress" aria-hidden><span style={{ width: `${Math.min(100, status.monthlyMinutes ? (status.usedSeconds / 60 / status.monthlyMinutes) * 100 : 100)}%` }} /></div>
          </Card>
          <Card className="sv-pad">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div><h2 className="sv-set-title">Phone numbers</h2><p className="sv-set-desc">Calls go out from your own Twilio number.</p></div>
              <Button icon={Plus} onClick={() => setPhoneOpen(true)}>Add number</Button>
            </div>
            {status.phones.map((p) => (
              <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: "1px solid var(--ds-border)" }}>
                <span style={{ flex: 1 }}>{p.number}{p.label ? <span className="sv-hint"> · {p.label}</span> : null}</span>
                <Badge tone={p.ready ? "green" : "yellow"}>{p.ready ? "Ready" : "Not ready"}</Badge>
                <button type="button" className="sv-icon-btn" aria-label={`Remove ${p.number}`} onClick={() => void removePhone(p.id, p.number)}><Trash2 className="sv-icon" aria-hidden /></button>
              </div>
            ))}
            {status.phones.length === 0 ? <p className="sv-hint">No number yet. Calls cannot start without one.</p> : null}
          </Card>
        </>
      ) : null}

      <AgentModal open={agentOpen} agent={editing} onClose={() => setAgentOpen(false)} onSaved={() => { setAgentOpen(false); void load(); }} />
      <Modal open={phoneOpen} title="Add a Twilio number" onClose={() => setPhoneOpen(false)}
        footer={<><Button onClick={() => setPhoneOpen(false)}>Cancel</Button><Button variant="primary" disabled={busy || !phone.number.trim() || !phone.accountSid.trim() || !phone.authToken.trim()} onClick={() => void addPhone()}>{busy ? "Adding…" : "Add number"}</Button></>}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {phoneError ? <p className="sv-banner is-error" role="alert" style={{ margin: 0 }}>{phoneError}</p> : null}
          <Field label="Phone number" htmlFor="ph-number"><input id="ph-number" className="sv-input" placeholder="+14155550123" value={phone.number} onChange={(e) => setPhone({ ...phone, number: e.target.value })} /></Field>
          <Field label="Label (optional)" htmlFor="ph-label"><input id="ph-label" className="sv-input" maxLength={40} value={phone.label} onChange={(e) => setPhone({ ...phone, label: e.target.value })} /></Field>
          <Field label="Twilio Account SID" htmlFor="ph-sid"><input id="ph-sid" className="sv-input" autoComplete="off" value={phone.accountSid} onChange={(e) => setPhone({ ...phone, accountSid: e.target.value })} /></Field>
          <Field label="Twilio Auth Token" htmlFor="ph-token"><input id="ph-token" type="password" className="sv-input" autoComplete="off" value={phone.authToken} onChange={(e) => setPhone({ ...phone, authToken: e.target.value })} /></Field>
          <p className="sv-hint" style={{ margin: 0 }}>The token is passed to the calling provider to connect the number. SendVybe does not store it.</p>
        </div>
      </Modal>
    </div>
  );
}
