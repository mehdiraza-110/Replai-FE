import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Pause, Phone, PhoneCall, PhoneIncoming, Play, Square, Users } from "lucide-react";
import { callingApi, type CallAgent, type CallingCampaign, type CallingOverview, type CallSettings } from "../../api/calling";
import { svPath } from "../../nav";
import { Badge, Button, Card, Field, Modal, StatCard } from "../../ui";
import { errorText } from "../cold-email/shared";
import { CallScheduleFields, defaultCallSettings } from "./CallScheduleFields";
import { CALL_STATUS_LABEL, CALL_STATUS_TONE } from "./CallsTab";

export const agentLabel = (a: CallAgent) => `${a.name}${a.companyName ? ` · ${a.companyName}` : ""} (#${a.id})`;

export function CallTotals({ totals }: { totals: CallingOverview["totals"] }) {
  const finished = totals.answered + totals.noAnswer;
  return (
    <div className="sv-stats">
      <StatCard label="Calls made" value={totals.calls.toLocaleString()} icon={PhoneCall} />
      <StatCard label="Leads called" value={totals.leadsCalled.toLocaleString()} icon={Users} />
      <StatCard label="Answered" value={finished ? `${totals.answered.toLocaleString()} (${Math.round((totals.answered / finished) * 100)}%)` : totals.answered.toLocaleString()} icon={PhoneIncoming} />
      <StatCard label="Talk time" value={`${Math.round(totals.seconds / 60).toLocaleString()} min`} icon={Clock} />
      <StatCard label="Waiting to be called" value={totals.waiting.toLocaleString()} icon={Phone} />
    </div>
  );
}

const fromCampaign = (c: CallingCampaign): CallSettings => c.schedule
  ? { agentId: c.agentId, days: c.schedule.days, windowStart: c.schedule.window_start, windowEnd: c.schedule.window_end, timezone: c.schedule.timezone, maxAttempts: c.schedule.max_attempts }
  : defaultCallSettings();

/** Which campaigns call, with which agent, and the controls to start, pause or stop them. */
export function CampaignCalling({ campaigns, agents, onSaved, onChanged }: { campaigns: CallingCampaign[]; agents: CallAgent[]; onSaved: (next: CallingOverview) => void; onChanged: () => Promise<void> }) {
  const [open, setOpen] = useState<CallingCampaign | null>(null);
  const [form, setForm] = useState<CallSettings>(defaultCallSettings);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setModalError("");
    setForm(fromCampaign(open));
  }, [open]);

  const launched = open?.callEnabled && open.callStatus !== "pending" && open.callStatus !== "error";

  async function save() {
    if (!open) return;
    setBusy(true);
    setModalError("");
    try {
      onSaved(await callingApi.saveCampaign(open.id, form));
      setOpen(null);
    } catch (caught) {
      setModalError(errorText(caught));
      // Calls may have been switched on even though the start failed, so show the row as it now is.
      void onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function act(c: CallingCampaign, action: "start" | "pause" | "resume" | "stop") {
    if (action === "stop" && !window.confirm(`Stop calling for "${c.name}"? Calls cannot be restarted afterwards. To take a break, pause instead.`)) return;
    setBusy(true);
    setError("");
    try {
      await callingApi.act(c.id, action);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      await onChanged();
      setBusy(false);
    }
  }

  return (
    <Card className="sv-pad">
      <h2 className="sv-set-title">Campaigns</h2>
      <p className="sv-set-desc">Turn on calls for any campaign, including one that is already sending email, and choose the agent that calls.</p>
      {error ? <p className="sv-banner is-error" role="alert">{error}</p> : null}
      {campaigns.length === 0 ? <p className="sv-hint">No campaigns yet. <Link to={svPath("cold-email-campaign-agent")} style={{ textDecoration: "underline" }}>Create one</Link>.</p> : (
        <div className="sv-table-wrap">
          <table className="sv-table">
            <thead><tr><th>Campaign</th><th>Calls</th><th>Agent</th><th>Leads with phone</th><th>Answered</th><th aria-label="Actions" /></tr></thead>
            <tbody>
              {campaigns.map((c) => {
                const agent = agents.find((a) => a.id === c.agentId);
                const status = c.callStatus;
                return (
                  <tr key={c.id}>
                    <td><Link className="sv-table-link" to={svPath(`cold-email-campaign-agent/${c.id}`)}>{c.name}</Link><div className="sv-hint">{c.email ? "Email" : "No email"} · {c.status}</div></td>
                    <td>{c.callEnabled && status ? <Badge tone={CALL_STATUS_TONE[status]}>{CALL_STATUS_LABEL[status]}</Badge> : <span className="sv-hint">Off</span>}{c.callEnabled && c.callError ? <div className="sv-hint">{c.callError}</div> : null}</td>
                    <td>{c.callEnabled ? (agent ? agentLabel(agent) : "—") : <span className="sv-hint">—</span>}</td>
                    <td>{c.leadsWithPhone.toLocaleString()} of {c.leads.toLocaleString()}</td>
                    <td>{c.callEnabled ? `${c.answered.toLocaleString()} of ${c.called.toLocaleString()}` : "—"}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                        {!c.callEnabled ? <Button size="sm" variant="primary" icon={Phone} disabled={busy || c.leadsWithPhone === 0 || agents.length === 0} onClick={() => setOpen(c)}>Start calls</Button> : null}
                        {c.callEnabled && (status === "pending" || status === "error") ? <Button size="sm" icon={Play} disabled={busy} onClick={() => void act(c, "start")}>Start</Button> : null}
                        {c.callEnabled && status === "live" ? <Button size="sm" icon={Pause} disabled={busy} onClick={() => void act(c, "pause")}>Pause</Button> : null}
                        {c.callEnabled && status === "paused" ? <Button size="sm" icon={Play} disabled={busy} onClick={() => void act(c, "resume")}>Resume</Button> : null}
                        {c.callEnabled && status !== "stopped" ? <Button size="sm" disabled={busy} onClick={() => setOpen(c)}>Agent and hours</Button> : null}
                        {c.callEnabled && (status === "live" || status === "paused" || status === "scheduled") ? <Button size="sm" icon={Square} disabled={busy} onClick={() => void act(c, "stop")}>Stop</Button> : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open !== null} wide title={open ? `${open.callEnabled ? "Calls for" : "Start calls for"} ${open.name}` : "Calls"} onClose={() => setOpen(null)}
        footer={<><Button onClick={() => setOpen(null)}>Cancel</Button><Button variant="primary" disabled={busy || !form.agentId || form.days.length === 0} onClick={() => void save()}>{busy ? "Saving…" : open?.callEnabled ? "Save" : "Start calling"}</Button></>}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {modalError ? <p className="sv-banner is-error" role="alert" style={{ margin: 0 }}>{modalError}</p> : null}
          <Field label="Agent" htmlFor="campaign-agent">
            <select id="campaign-agent" className="sv-select" value={form.agentId ?? ""} onChange={(e) => setForm({ ...form, agentId: Number(e.target.value) || null })}>
              <option value="">Choose an agent</option>
              {agents.map((a) => <option key={a.id} value={a.id}>{agentLabel(a)}</option>)}
            </select>
          </Field>
          <CallScheduleFields value={form} onChange={setForm} />
          <p className="sv-hint" style={{ margin: 0 }}>{!open?.callEnabled ? `Calls begin inside these hours as soon as you confirm, to ${open?.leadsWithPhone.toLocaleString() ?? 0} leads with a phone number.` : launched ? "Changes apply from the next call. A call in progress is not affected." : "Saving also tries to start the calls."}</p>
        </div>
      </Modal>
    </Card>
  );
}
