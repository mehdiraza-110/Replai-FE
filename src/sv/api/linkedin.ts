import { apiRequest } from "../../services/api";

export type LinkedInStatus = "pending" | "live" | "paused" | "stopped" | "completed";

export interface LinkedInConnection {
  /** False when the server has no LinkedIn provider configured. */
  enabled: boolean;
  connected: boolean;
  account: { name: string; status: "connected" | "disconnected" } | null;
  limits: { invitesPerDay: number; invitesPerWeek: number };
}

export interface SearchOption { id: string; name: string }
export interface LinkedInSearch { keywords: string; title: string; locations: SearchOption[]; industries: SearchOption[]; maxLeads: number }

export interface LinkedInSettings {
  note: string;
  messages: Array<{ body: string; delayDays: number }>;
  days: string[];
  windowStart: string;
  windowEnd: string;
  timezone: string;
  search: LinkedInSearch;
}

export interface LinkedInSummary {
  status: LinkedInStatus;
  error: string | null;
  account: string | null;
  schedule: { days: string[]; windowStart: string; windowEnd: string; timezone: string };
  searching: boolean;
  progress: { total: number; queued: number; invited: number; connected: number; replied: number; skipped: number };
  limits: { invitesPerDay: number; invitesPerWeek: number };
}

export interface LinkedInLead {
  id: number;
  fullName: string;
  headline: string;
  location: string;
  profileUrl: string | null;
  source: "import" | "search";
  status: "queued" | "invited" | "connected" | "replied" | "completed" | "skipped" | "failed";
  skippedReason: string | null;
  messagesSent: number;
  lastReply: string | null;
}

export interface LinkedInLeadPage { items: LinkedInLead[]; page: number; limit: number; total: number; totalPages: number }

async function data<T>(request: Promise<{ data: T }>): Promise<T> {
  return (await request).data;
}
const send = (method: string, body?: unknown): RequestInit => ({ method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });

export const linkedInApi = {
  status: () => data(apiRequest<LinkedInConnection>("/api/v1/linkedin/status")),
  connect: () => data(apiRequest<{ url: string }>("/api/v1/linkedin/connect", send("POST", {}))),
  complete: (state: string, accountId: string) => data(apiRequest<LinkedInConnection>("/api/v1/linkedin/connect/complete", send("POST", { state, accountId }))),
  disconnect: () => data(apiRequest<LinkedInConnection>("/api/v1/linkedin/account", send("DELETE"))),
  searchOptions: (type: "LOCATION" | "INDUSTRY", keywords: string) => data(apiRequest<SearchOption[]>(`/api/v1/linkedin/search-parameters?type=${type}&keywords=${encodeURIComponent(keywords)}`)),
  preview: (search: LinkedInSearch) => data(apiRequest<{ total: number | null; people: Array<{ providerUserId: string; fullName: string; headline: string; location: string }> }>("/api/v1/linkedin/preview", send("POST", search))),
  summary: (id: number) => data(apiRequest<LinkedInSummary>(`/api/v1/campaigns/${id}/linkedin`)),
  leads: (id: number, page: number, status: string) => data(apiRequest<LinkedInLeadPage>(`/api/v1/campaigns/${id}/linkedin/leads?page=${page}${status ? `&status=${status}` : ""}`)),
  act: (id: number, action: "start" | "pause" | "resume" | "stop") => data(apiRequest<LinkedInSummary>(`/api/v1/campaigns/${id}/linkedin/actions`, send("POST", { action }))),
};
