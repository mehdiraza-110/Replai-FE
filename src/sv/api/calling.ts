import { apiRequest } from "../../services/api";

export type CallStatus = "pending" | "scheduled" | "live" | "paused" | "stopped" | "completed" | "error";

export interface CallingStatus {
  /** False when the server has no calling service configured; the other fields are then absent. */
  enabled: boolean;
  monthlyMinutes: number;
  usedSeconds: number;
  blockedReason: string | null;
  phones: Array<{ id: number; number: string; label: string; ready: boolean }>;
}

export interface CallAgent {
  id: number;
  name: string;
  companyName: string;
  industry: string;
  openingMessage: string;
  prompt: string;
  language: string;
}

export type CallAgentInput = Pick<CallAgent, "name" | "companyName" | "industry" | "openingMessage" | "prompt">;

export interface CallSettings {
  agentId: number | null;
  /** 0 is Sunday. */
  days: number[];
  windowStart: string;
  windowEnd: string;
  timezone: string;
  maxAttempts: number;
}

export interface CallSummary {
  status: CallStatus;
  error: string | null;
  schedule: { days: number[]; window_start: string; window_end: string; timezone: string } | null;
  syncedAt: string | null;
  progress: { total: number; queued: number; calling: number; answered: number; noAnswer: number; skipped: number; totalSeconds: number };
}

export interface CallRow {
  id: number;
  email: string;
  fullName: string;
  company: string;
  phone: string;
  status: "pending" | "queued" | "calling" | "answered" | "no_answer" | "skipped";
  skippedReason: string | null;
  attempts: number;
  outcome: string | null;
  durationSeconds: number | null;
  hasConversation: boolean;
  calledAt: string | null;
  nextAttemptAt: string | null;
}

export interface CallingCampaign {
  id: number;
  name: string;
  email: boolean;
  status: string;
  callEnabled: boolean;
  callStatus: CallStatus | null;
  callError: string | null;
  agentId: number | null;
  schedule: { days: number[]; window_start: string; window_end: string; timezone: string; max_attempts: number } | null;
  leads: number;
  leadsWithPhone: number;
  called: number;
  answered: number;
}

export interface CallingOverview {
  totals: { calls: number; leadsCalled: number; answered: number; noAnswer: number; waiting: number; seconds: number };
  campaigns: CallingCampaign[];
}

export interface CallDetail {
  outcome: string | null;
  durationSeconds: number | null;
  startedAt: string | null;
  summary: string | null;
  nextSteps: string | string[] | null;
  transcript: Array<{ at: number; who: "agent" | "lead"; text: string }>;
  hasRecording: boolean;
}

export interface CallPage {
  items: CallRow[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

async function data<T>(request: Promise<{ data: T }>): Promise<T> {
  return (await request).data;
}
const send = (method: string, body?: unknown): RequestInit => ({ method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });

export const callingApi = {
  status: () => data(apiRequest<CallingStatus>("/api/v1/calling/status")),
  addPhone: (body: { number: string; label: string; accountSid: string; authToken: string }) => data(apiRequest<CallingStatus>("/api/v1/calling/phones", send("POST", body))),
  removePhone: (id: number) => data(apiRequest<CallingStatus>(`/api/v1/calling/phones/${id}`, send("DELETE"))),
  overview: () => data(apiRequest<CallingOverview>("/api/v1/calling/overview")),
  saveCampaign: (campaignId: number, body: CallSettings) => data(apiRequest<CallingOverview>(`/api/v1/calling/campaigns/${campaignId}`, send("PUT", body))),
  agents: () => data(apiRequest<CallAgent[]>("/api/v1/calling/agents")),
  createAgent: (body: CallAgentInput) => data(apiRequest<CallAgent>("/api/v1/calling/agents", send("POST", body))),
  updateAgent: (id: number, body: CallAgentInput) => data(apiRequest<CallAgent>(`/api/v1/calling/agents/${id}`, send("PATCH", body))),
  summary: (campaignId: number) => data(apiRequest<CallSummary>(`/api/v1/campaigns/${campaignId}/calls/summary`)),
  list: (campaignId: number, page: number, status: string) => data(apiRequest<CallPage>(`/api/v1/campaigns/${campaignId}/calls?page=${page}${status ? `&status=${status}` : ""}`)),
  act: (campaignId: number, action: "start" | "pause" | "resume" | "stop") => data(apiRequest<CallSummary>(`/api/v1/campaigns/${campaignId}/calls/actions`, send("POST", { action }))),
  detail: (campaignId: number, leadId: number) => data(apiRequest<CallDetail>(`/api/v1/campaigns/${campaignId}/calls/${leadId}`)),
  recording: (campaignId: number, leadId: number) => data(apiRequest<{ url: string }>(`/api/v1/campaigns/${campaignId}/calls/${leadId}/recording`)),
};
