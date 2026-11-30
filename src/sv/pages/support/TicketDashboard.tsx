import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CircleDot, Search, UserCheck, UserX } from "lucide-react";
import { feedbackApi, type InboxPage, type TicketAssignee, type TicketPriority, type TicketStatus } from "../../api/feedback";
import { FeedbackDetail } from "../../feedback/FeedbackDetail";
import { TicketCard } from "../../feedback/TicketCard";
import { TicketSettings } from "../../feedback/TicketSettings";
import { FEEDBACK_PRIORITIES, FEEDBACK_STATUSES } from "../../feedback/feedbackStatus";
import { markTicketsSeen } from "../../feedback/useTicketAlerts";
import { useSvTitle } from "../../layout/chrome";
import { EmptyState, PageHeader, SkeletonCard } from "../../ui";
import { Pager } from "../crm/shared";

type Tab = TicketStatus | "all" | "settings";
const TABS: { id: Tab; label: string }[] = [{ id: "all", label: "All" }, ...FEEDBACK_STATUSES.map((s) => ({ id: s.id as Tab, label: s.label })), { id: "settings", label: "Settings" }];

/** Support team: every ticket, with status tabs, search, and the settings for recordings and Asana. */
export function TicketDashboard() {
  useSvTitle([{ label: "Support" }, { label: "Ticket dashboard" }]);
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<InboxPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [priority, setPriority] = useState<TicketPriority | "">("");
  // "", "me", "unassigned" or a user id.
  const [assignee, setAssignee] = useState("");
  const [overdue, setOverdue] = useState(false);
  const [members, setMembers] = useState<TicketAssignee[]>([]);

  useEffect(() => { feedbackApi.assignees().then(setMembers).catch(() => setMembers([])); }, []);

  useEffect(() => { markTicketsSeen(); }, []);
  useEffect(() => { const t = window.setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300); return () => window.clearTimeout(t); }, [search]);

  const load = useCallback(() => {
    if (tab === "settings") return;
    feedbackApi.inbox({ status: tab === "all" ? undefined : tab, priority: priority || undefined, assignee: assignee || undefined, overdue, search: query || undefined, page }).then((d) => { setData(d); setError(null); }).catch((e) => setError(e instanceof Error ? e.message : "We could not load the tickets."));
  }, [tab, query, page, priority, assignee, overdue]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    // New tickets show up without a reload, and the team badge stays cleared while this page is open.
    const refresh = () => { markTicketsSeen(); load(); };
    window.addEventListener("ticket-new", refresh);
    const timer = window.setInterval(load, 60_000);
    return () => { window.removeEventListener("ticket-new", refresh); window.clearInterval(timer); };
  }, [load]);

  const anyFilter = priority !== "" || assignee !== "" || overdue || query !== "";
  const clear = () => { setPriority(""); setAssignee(""); setOverdue(false); setSearch(""); setPage(1); };
  const sm = data?.summary;
  const stats = [
    { id: "overdue", label: "Overdue", value: sm?.overdue, icon: AlertTriangle, risk: true, on: overdue, toggle: () => setOverdue((v) => !v) },
    { id: "progress", label: "In progress", value: sm?.inProgress, icon: CircleDot, on: tab === "in_progress", toggle: () => setTab((t) => (t === "in_progress" ? "all" : "in_progress")) },
    { id: "unassigned", label: "Unassigned", value: sm?.unassigned, icon: UserX, on: assignee === "unassigned", toggle: () => setAssignee((a) => (a === "unassigned" ? "" : "unassigned")) },
    { id: "mine", label: "Assigned to me", value: sm?.assignedToMe, icon: UserCheck, on: assignee === "me", toggle: () => setAssignee((a) => (a === "me" ? "" : "me")) },
  ];

  return (
    <div className="sv-page">
      <PageHeader title="Ticket dashboard" subtitle="Everything people have reported. Set a priority, assign it, watch what is overdue, reply, or open the Asana task." />
      <div className="sv-fb-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`sv-fb-tab${tab === t.id ? " is-on" : ""}`} onClick={() => { setTab(t.id); setPage(1); setData(null); }}>
            {t.label}{t.id !== "settings" && data ? <span className="sv-fb-count">{data.counts[t.id as keyof typeof data.counts]}</span> : null}
          </button>
        ))}
      </div>

      {tab === "settings" ? <TicketSettings /> : (
        <>
          <div className="sv-fb-summary">
            {stats.map((x) => (
              <button key={x.id} type="button" aria-pressed={x.on} className={`sv-fb-stat${x.risk && (x.value ?? 0) > 0 ? " is-risk" : ""}${x.on ? " is-on" : ""}`} onClick={() => { x.toggle(); setPage(1); }}>
                <strong>{x.value ?? "–"}</strong>
                <span>{x.label}</span>
              </button>
            ))}
          </div>
          <div className="sv-fb-filters">
            <label className="sv-settings-search" style={{ width: 280, height: 36 }}>
              <Search className="sv-icon" aria-hidden />
              <input placeholder="Search title, text, name or email…" aria-label="Search tickets" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <select className="sv-select" aria-label="Priority" value={priority} onChange={(e) => { setPriority(e.target.value as TicketPriority | ""); setPage(1); }}>
              <option value="">Any priority</option>
              {FEEDBACK_PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <select className="sv-select" aria-label="Assigned to" value={assignee} onChange={(e) => { setAssignee(e.target.value); setPage(1); }}>
              <option value="">Anyone</option>
              <option value="me">Assigned to me</option>
              <option value="unassigned">Unassigned</option>
              {members.map((m) => <option key={m.id} value={String(m.id)}>{m.name}</option>)}
            </select>
            <button type="button" className={`sv-filter${overdue ? " is-on" : ""}`} aria-pressed={overdue} onClick={() => { setOverdue((v) => !v); setPage(1); }}>Overdue only</button>
            {anyFilter ? <button type="button" className="sv-filter" onClick={clear}>Clear filters</button> : null}
          </div>
          {error ? <p className="sv-fb-error" role="alert">{error}</p> : null}
          {!data && !error ? <SkeletonCard lines={6} /> : null}
          {data && data.items.length === 0 ? <EmptyState title="No tickets here" body={anyFilter ? "Nothing matches those filters." : "New tickets will show up here as they arrive."} /> : null}
          {data && data.items.length > 0 ? <div className="sv-fb-list">{data.items.map((t) => <TicketCard key={t.id} ticket={t} showReporter onOpen={() => setOpen(t.id)} />)}</div> : null}
          {data ? <Pager page={data.page} limit={data.pageSize} total={data.total} totalPages={Math.max(1, Math.ceil(data.total / data.pageSize))} onPage={setPage} /> : null}
        </>
      )}
      <FeedbackDetail id={open} staff members={members} onClose={() => { setOpen(null); load(); }} onChanged={load} />
    </div>
  );
}
