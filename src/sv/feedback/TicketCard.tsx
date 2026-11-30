import { MessageSquare, Ticket as TicketIcon, Video } from "lucide-react";
import type { Ticket } from "../api/feedback";
import { FeedbackStatusBadge, PriorityBadge, dueLabel, formatDateTime } from "./feedbackStatus";

/**
 * One row of a ticket list, drawn as a ticket: a stub with the number, a perforated edge, then the details.
 * `showReporter` is the team inbox, which also shows who it is assigned to, the due date, overdue flag and priority.
 */
export function TicketCard({ ticket, onOpen, showReporter }: { ticket: Ticket; onOpen: () => void; showReporter?: boolean }) {
  return (
    <button type="button" className="sv-fb-card" onClick={onOpen}>
      <span className="sv-fb-stub">
        <TicketIcon className="sv-icon" aria-hidden />
        <span className="sv-fb-num"><span className="sv-sr-only">Ticket </span>#{ticket.ticketNumber}</span>
      </span>
      <span className="sv-fb-perf" aria-hidden />
      <span className="sv-fb-card-main">
        <span className="sv-fb-card-title">
          {ticket.hasUnread ? <span className="sv-fb-dot" aria-label="New activity" /> : null}
          {ticket.issueName}
        </span>
        <span className="sv-fb-card-sub">
          {showReporter && ticket.reporter ? <>{ticket.reporter.name}{ticket.reporter.email ? ` · ${ticket.reporter.email}` : ""} · {ticket.assignee ? `Assigned to ${ticket.assignee.name}` : "Unassigned"}</> : null}
          {!showReporter ? formatDateTime(ticket.createdAt) : null}
          {ticket.workspaceName ? `${showReporter ? " · " : " · "}${ticket.workspaceName}` : ""}
        </span>
      </span>
      <span className="sv-fb-card-meta">
        {showReporter ? <span className="sv-fb-when">{formatDateTime(ticket.createdAt)}</span> : null}
        {ticket.hasRecording ? <Video className="sv-icon" aria-label="Has a recording" /> : null}
        <span className="sv-fb-replies" title="Replies"><MessageSquare className="sv-icon" aria-hidden />{ticket.replyCount ?? 0}</span>
        {showReporter && ticket.dueAt ? <span className={`sv-fb-due${ticket.overdue ? " is-overdue" : ""}`}>{dueLabel(ticket.dueAt, ticket.overdue)}</span> : null}
        {showReporter ? <PriorityBadge priority={ticket.priority} /> : null}
        <FeedbackStatusBadge status={ticket.status} />
      </span>
    </button>
  );
}
