import { Badge, type BadgeTone } from "../ui";
import type { TicketPriority, TicketStatus } from "../api/feedback";

export const FEEDBACK_STATUSES: { id: TicketStatus; label: string; tone: BadgeTone; hint: string }[] = [
  { id: "pending", label: "Pending", tone: "yellow", hint: "Waiting for the team" },
  { id: "in_review", label: "In review", tone: "blue", hint: "The team picked it up" },
  { id: "in_progress", label: "In progress", tone: "orange", hint: "Someone is working on it now" },
  { id: "approved", label: "Approved", tone: "green", hint: "Accepted, will act" },
  { id: "rejected", label: "Rejected", tone: "red", hint: "Won't act, see the reply" },
  { id: "resolved", label: "Resolved", tone: "purple", hint: "Done" },
];

export function FeedbackStatusBadge({ status }: { status: TicketStatus }) {
  const s = FEEDBACK_STATUSES.find((x) => x.id === status) ?? FEEDBACK_STATUSES[0];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export const FEEDBACK_PRIORITIES: { id: TicketPriority; label: string; tone: BadgeTone }[] = [
  { id: "low", label: "Low", tone: "neutral" },
  { id: "medium", label: "Medium", tone: "blue" },
  { id: "high", label: "High", tone: "orange" },
];

export function PriorityBadge({ priority }: { priority?: TicketPriority }) {
  const p = FEEDBACK_PRIORITIES.find((x) => x.id === priority) ?? FEEDBACK_PRIORITIES[1];
  return <Badge tone={p.tone}>{p.label}</Badge>;
}

/** "Due Dec 1", or "3 days overdue" once it has passed. */
export function dueLabel(dueAt: string | null | undefined, overdue: boolean | undefined) {
  if (!dueAt) return "";
  const due = new Date(dueAt);
  if (overdue) {
    const days = Math.max(1, Math.floor((Date.now() - due.getTime()) / 86_400_000));
    return `${days} day${days === 1 ? "" : "s"} overdue`;
  }
  return `Due ${due.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

/** An ISO date-time as the value of <input type="date"> (local day). */
export function toDateInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "Nov 25, 2026, 11:10 PM" for the ticket list. */
export function formatDateTime(iso: string | null | undefined) {
  return iso ? new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";
}

export function formatWhen(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} min ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} h ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
}

export function formatLength(seconds: number | null | undefined) {
  if (!seconds && seconds !== 0) return "";
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
