import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pause, Play, Square } from "lucide-react";
import { linkedInApi, type LinkedInLead, type LinkedInLeadPage, type LinkedInStatus, type LinkedInSummary } from "../../api/linkedin";
import { svPath } from "../../nav";
import { Badge, type BadgeTone, Button, Card, Menu, SkeletonCard, StatCard } from "../../ui";
import { errorText } from "../cold-email/shared";

export const LINKEDIN_STATUS_LABEL: Record<LinkedInStatus, string> = { pending: "Not started", live: "Running", paused: "Paused", stopped: "Stopped", completed: "Completed" };
export const LINKEDIN_STATUS_TONE: Record<LinkedInStatus, BadgeTone> = { pending: "neutral", live: "green", paused: "yellow", stopped: "neutral", completed: "blue" };

const ROW_LABEL: Record<LinkedInLead["status"], string> = { queued: "Queued", invited: "Invited", connected: "Connected", replied: "Replied", completed: "Messaged", skipped: "Skipped", failed: "Failed" };
const ROW_TONE: Record<LinkedInLead["status"], BadgeTone> = { queued: "neutral", invited: "blue", connected: "purple", replied: "green", completed: "neutral", skipped: "neutral", failed: "red" };

export function LinkedInTab({ id, onChanged }: { id: number; onChanged: () => void }) {
  const [summary, setSummary] = useState<LinkedInSummary | null>(null);
  const [data, setData] = useState<LinkedInLeadPage | null>(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<LinkedInLead["status"] | "">("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, list] = await Promise.all([linkedInApi.summary(id), linkedInApi.leads(id, page, filter)]);
      setSummary(s);
      setData(list);
      setError("");
    } catch (caught) {
      setError(errorText(caught));
    }
  }, [id, page, filter]);
  useEffect(() => { void load(); }, [load]);
  const live = summary?.status === "live";
  useEffect(() => {
    if (!live) return undefined;
    const timer = window.setInterval(() => void load(), 30000);
    return () => window.clearInterval(timer);
  }, [live, load]);

  async function act(action: "start" | "pause" | "resume" | "stop") {
    if (action === "stop" && !window.confirm("Stop LinkedIn outreach for this campaign? It cannot be restarted. To take a break, pause instead.")) return;
    setBusy(true);
    setError("");
    try {
      setSummary(await linkedInApi.act(id, action));
      await load();
      onChanged();
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  }

  if (!summary) return error ? <p className="sv-banner is-error" role="alert">{error}</p> : <SkeletonCard lines={6} />;
  const { status, progress, schedule, limits } = summary;
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span className="sv-actions"><Badge tone={LINKEDIN_STATUS_TONE[status]}>{LINKEDIN_STATUS_LABEL[status]}</Badge>{summary.account ? <span className="sv-hint">From {summary.account}</span> : null}</span>
        <span className="sv-actions">
          {status === "pending" ? <Button variant="primary" icon={Play} disabled={busy} onClick={() => void act("start")}>Start outreach</Button> : null}
          {status === "live" ? <Button icon={Pause} disabled={busy} onClick={() => void act("pause")}>Pause LinkedIn</Button> : null}
          {status === "paused" ? <Button variant="primary" icon={Play} disabled={busy} onClick={() => void act("resume")}>Resume LinkedIn</Button> : null}
          {status === "live" || status === "paused" ? <Button variant="danger" icon={Square} disabled={busy} onClick={() => void act("stop")}>Stop LinkedIn</Button> : null}
        </span>
      </div>
      <p className="sv-hint" style={{ margin: 0 }}>Runs {schedule.days.join(", ")}, {schedule.windowStart} to {schedule.windowEnd} ({schedule.timezone?.replace(/_/g, " ")}), at most {limits.invitesPerDay} invitations a day, a few minutes apart. Acceptances can take several hours to show.{summary.searching ? " Still finding people." : ""}</p>
      {error ? <p className="sv-banner is-error" role="alert" style={{ margin: 0 }}>{error}</p> : null}
      {summary.error ? <p className="sv-banner is-error" role="alert" style={{ margin: 0 }}><span>{summary.error} <Link to={svPath("settings/linkedin")} style={{ textDecoration: "underline" }}>LinkedIn settings</Link></span></p> : null}

      <div className="sv-stats">
        <StatCard label="People" value={progress.total.toLocaleString()} />
        <StatCard label="Invited" value={progress.invited.toLocaleString()} />
        <StatCard label="Connected" value={progress.connected.toLocaleString()} />
        <StatCard label="Replied" value={progress.replied.toLocaleString()} />
        <StatCard label="Queued" value={progress.queued.toLocaleString()} />
      </div>

      <div><Menu className="sv-filter" label="Filter people by status" trigger={<>{filter ? ROW_LABEL[filter] : "Everyone"}</>}
        items={[{ label: "Everyone", selected: !filter, onSelect: () => { setFilter(""); setPage(1); } }, ...(Object.keys(ROW_LABEL) as LinkedInLead["status"][]).map((s) => ({ label: ROW_LABEL[s], selected: filter === s, onSelect: () => { setFilter(s); setPage(1); } }))]} /></div>

      <Card>
        <div className="sv-table-wrap">
          <table className="sv-table">
            <thead><tr><th>Person</th><th>Status</th><th>Latest</th><th className="is-num">Messages</th><th /></tr></thead>
            <tbody>
              {data?.items.map((row) => (
                <tr key={row.id}>
                  <td><div style={{ fontWeight: 500 }}>{row.fullName}</div><div className="sv-hint">{[row.headline, row.location].filter(Boolean).join(" · ")}</div></td>
                  <td><Badge tone={ROW_TONE[row.status]}>{ROW_LABEL[row.status]}</Badge></td>
                  <td>{row.lastReply ?? row.skippedReason ?? "—"}</td>
                  <td className="is-num">{row.messagesSent}</td>
                  <td>{row.profileUrl ? <a className="sv-link" href={row.profileUrl} target="_blank" rel="noreferrer">Profile</a> : null}</td>
                </tr>
              ))}
              {data && data.items.length === 0 ? <tr><td colSpan={5} className="sv-hint" style={{ padding: 20 }}>{filter ? "Nobody matches this filter." : summary.searching ? "People appear here as they are found." : "Nobody yet. Leads need a LinkedIn profile link to be reached here."}</td></tr> : null}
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
    </>
  );
}
