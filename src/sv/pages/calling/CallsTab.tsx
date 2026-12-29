import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pause, Play, Square } from "lucide-react";
import { callingApi, type CallDetail, type CallPage, type CallRow, type CallStatus, type CallSummary } from "../../api/calling";
import { svPath } from "../../nav";
import { Badge, type BadgeTone, Button, Card, Menu, Modal, SkeletonCard, StatCard } from "../../ui";
import { errorText } from "../cold-email/shared";

export const CALL_STATUS_LABEL: Record<CallStatus, string> = { pending: "Not started", scheduled: "Scheduled", live: "Calling", paused: "Paused", stopped: "Stopped", completed: "Completed", error: "Needs attention" };
export const CALL_STATUS_TONE: Record<CallStatus, BadgeTone> = { pending: "neutral", scheduled: "blue", live: "green", paused: "yellow", stopped: "neutral", completed: "blue", error: "red" };

const ROW_LABEL: Record<CallRow["status"], string> = { pending: "Waiting", queued: "Queued", calling: "On call", answered: "Answered", no_answer: "No answer", skipped: "Skipped" };
const ROW_TONE: Record<CallRow["status"], BadgeTone> = { pending: "neutral", queued: "neutral", calling: "purple", answered: "green", no_answer: "yellow", skipped: "neutral" };

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const duration = (seconds: number | null) => (seconds ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : "—");

function CallModal({ campaignId, row, onClose }: { campaignId: number; row: CallRow | null; onClose: () => void }) {
  const [detail, setDetail] = useState<CallDetail | null>(null);
  const [audio, setAudio] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    setDetail(null);
    setAudio("");
    setError("");
    if (!row) return;
    let cancelled = false;
    callingApi.detail(campaignId, row.id).then((d) => !cancelled && setDetail(d)).catch((caught) => !cancelled && setError(errorText(caught)));
    return () => { cancelled = true; };
  }, [campaignId, row]);

  const nextSteps = detail?.nextSteps ? ([] as string[]).concat(detail.nextSteps) : [];
  return (
    <Modal open={row !== null} wide title={row ? `Call with ${row.fullName || row.email}` : "Call"} onClose={onClose} footer={<Button onClick={onClose}>Close</Button>}>
      {error ? <p className="sv-banner is-error" role="alert">{error}</p> : null}
      {!detail && !error ? <SkeletonCard lines={5} /> : null}
      {detail && row ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <p className="sv-hint" style={{ margin: 0 }}>{row.phone} · {duration(detail.durationSeconds)}{detail.outcome ? ` · ${detail.outcome}` : ""}</p>
          {detail.summary ? <div><strong>Summary</strong><p style={{ margin: "4px 0 0", whiteSpace: "pre-wrap" }}>{detail.summary}</p></div> : null}
          {nextSteps.length ? <div><strong>Next steps</strong><ul style={{ margin: "4px 0 0" }}>{nextSteps.map((s, i) => <li key={i}>{s}</li>)}</ul></div> : null}
          {detail.hasRecording ? (
            audio ? <audio controls autoPlay src={audio} style={{ width: "100%" }} />
              : <div><Button icon={Play} onClick={() => callingApi.recording(campaignId, row.id).then((r) => setAudio(r.url)).catch((caught) => setError(errorText(caught)))}>Play recording</Button></div>
          ) : null}
          <div>
            <strong>Transcript</strong>
            {detail.transcript.length ? detail.transcript.map((line, i) => <p key={i} style={{ margin: "6px 0 0" }}><b>{line.who === "agent" ? "Agent" : "Lead"}:</b> {line.text}</p>) : <p className="sv-hint">No transcript for this call.</p>}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

export function CallsTab({ id, onChanged }: { id: number; onChanged: () => void }) {
  const [summary, setSummary] = useState<CallSummary | null>(null);
  const [data, setData] = useState<CallPage | null>(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<CallRow["status"] | "">("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<CallRow | null>(null);

  const load = useCallback(async () => {
    try {
      const [s, list] = await Promise.all([callingApi.summary(id), callingApi.list(id, page, filter)]);
      setSummary(s);
      setData(list);
      setError("");
    } catch (caught) {
      setError(errorText(caught));
    }
  }, [id, page, filter]);
  useEffect(() => { void load(); }, [load]);

  // The server pulls results every minute, so refresh while calls can still change.
  const moving = summary ? summary.status === "live" || summary.status === "scheduled" || summary.progress.calling > 0 : false;
  useEffect(() => {
    if (!moving) return undefined;
    const timer = window.setInterval(() => void load(), 15000);
    return () => window.clearInterval(timer);
  }, [moving, load]);

  async function act(action: "start" | "pause" | "resume" | "stop") {
    if (action === "stop" && !window.confirm("Stop calling for this campaign? Calls cannot be restarted afterwards. To take a break, pause instead.")) return;
    setBusy(true);
    setError("");
    try {
      setSummary(await callingApi.act(id, action));
      await load();
      onChanged();
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  }

  if (!summary) return error ? <p className="sv-banner is-error" role="alert">{error}</p> : <SkeletonCard lines={6} />;
  const { status, progress, schedule } = summary;
  // Said out loud, because calls queued outside these hours otherwise look stuck.
  const hours = schedule ? `Calls go out ${schedule.days.map((d) => WEEKDAY[d]).join(", ")}, ${schedule.window_start} to ${schedule.window_end} (${schedule.timezone.replace(/_/g, " ")}).` : "";
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <Badge tone={CALL_STATUS_TONE[status]}>{CALL_STATUS_LABEL[status]}</Badge>
        <span className="sv-actions">
          {status === "pending" || status === "error" ? <Button variant="primary" icon={Play} disabled={busy} onClick={() => void act("start")}>{busy ? "Starting…" : status === "error" ? "Try again" : "Start calling"}</Button> : null}
          {status === "live" ? <Button icon={Pause} disabled={busy} onClick={() => void act("pause")}>Pause calls</Button> : null}
          {status === "paused" ? <Button variant="primary" icon={Play} disabled={busy} onClick={() => void act("resume")}>Resume calls</Button> : null}
          {status === "live" || status === "paused" || status === "scheduled" ? <Button variant="danger" icon={Square} disabled={busy} onClick={() => void act("stop")}>Stop calls</Button> : null}
        </span>
      </div>
      {hours ? <p className="sv-hint" style={{ margin: 0 }}>{hours}</p> : null}
      {error ? <p className="sv-banner is-error" role="alert" style={{ margin: 0 }}>{error}</p> : null}
      {summary.error ? <p className="sv-banner is-error" role="alert" style={{ margin: 0 }}><span>{summary.error}{/number|minutes/i.test(summary.error) ? <> <Link to={svPath("settings/calling")} style={{ textDecoration: "underline" }}>Calling settings</Link></> : null}</span></p> : null}

      <div className="sv-stats">
        <StatCard label="Leads" value={progress.total.toLocaleString()} />
        <StatCard label="Answered" value={progress.answered.toLocaleString()} />
        <StatCard label="No Answer" value={progress.noAnswer.toLocaleString()} />
        <StatCard label="Still to Call" value={(progress.queued + progress.calling).toLocaleString()} />
        <StatCard label="Minutes" value={Math.ceil(progress.totalSeconds / 60).toLocaleString()} />
      </div>

      <div><Menu className="sv-filter" label="Filter calls by status" trigger={<>{filter ? ROW_LABEL[filter] : "All calls"}</>}
        items={[{ label: "All calls", selected: !filter, onSelect: () => { setFilter(""); setPage(1); } }, ...(Object.keys(ROW_LABEL) as CallRow["status"][]).map((s) => ({ label: ROW_LABEL[s], selected: filter === s, onSelect: () => { setFilter(s); setPage(1); } }))]} /></div>

      <Card>
        <div className="sv-table-wrap">
          <table className="sv-table">
            <thead><tr><th>Lead</th><th>Phone</th><th>Status</th><th>Outcome</th><th className="is-num">Length</th><th className="is-num">Attempts</th><th /></tr></thead>
            <tbody>
              {data?.items.map((row) => (
                <tr key={row.id}>
                  <td><div style={{ fontWeight: 500 }}>{row.fullName || row.email}</div>{row.company ? <div className="sv-hint">{row.company}</div> : null}</td>
                  <td>{row.phone || "—"}</td>
                  <td><Badge tone={ROW_TONE[row.status]}>{ROW_LABEL[row.status]}</Badge></td>
                  <td>{row.skippedReason ?? row.outcome ?? "—"}</td>
                  <td className="is-num">{duration(row.durationSeconds)}</td>
                  <td className="is-num">{row.attempts}</td>
                  <td>{row.hasConversation ? <Button size="sm" onClick={() => setOpen(row)}>View call</Button> : null}</td>
                </tr>
              ))}
              {data && data.items.length === 0 ? <tr><td colSpan={7} className="sv-hint" style={{ padding: 20 }}>{filter ? "No calls match this filter." : "No calls yet."}</td></tr> : null}
            </tbody>
          </table>
        </div>
      </Card>
      {data && data.totalPages > 1 ? (
        <span className="sv-actions" style={{ justifyContent: "flex-end" }}>
          <Button size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button size="sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
        </span>
      ) : null}
      <CallModal campaignId={id} row={open} onClose={() => setOpen(null)} />
    </>
  );
}
