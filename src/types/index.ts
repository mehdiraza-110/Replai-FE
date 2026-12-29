export type StatusTone = "default" | "accent" | "success" | "warning" | "danger";

export type WarmupStage = "New" | "Ramping" | "Steady State" | "Paused";

export interface MailerMailbox {
  id: number;
  email: string;
  status: "Active" | "Paused" | "Error";
  warmupStage: WarmupStage;
  warmupEnabled: boolean;
  dailyLimit: number;
  sentToday: number;
  warmupDailyLimit: number;
  warmupSentToday: number;
  totalEmailsSent: number;
  warmupDeliverability7d: number;
  replyRate7d: number;
  bounceRate3d: number | null;
  campaignName: string | null;
  reputationStatus: "Healthy" | "Watch" | "At Risk";
  lastSentAt: string | null;
}

export interface MailerDomain {
  id: number;
  domain: string;
  registrar: string;
  spfStatus: "Verified" | "Pending" | "Failed";
  dkimStatus: "Verified" | "Pending" | "Failed";
  dmarcStatus: "Verified" | "Pending" | "Failed";
  mxStatus: "Verified" | "Pending" | "Failed";
  status: "Active" | "Provisioning" | "Suspended";
  mailboxes: MailerMailbox[];
}

export type DnsCheckStatus = "Not started" | "Pending" | "Success" | "Failed";

export interface Domain {
  id: number;
  domain: string;
  registrar: string;
  dnsProvider: string;
  spfStatus: DnsCheckStatus;
  dkimStatus: DnsCheckStatus;
  dmarcStatus: DnsCheckStatus;
  mxStatus: DnsCheckStatus;
  provider: string;
  status: "Provisioning" | "Pending Verification" | "Verified" | "Failed";
  reputation: string;
  lastCheckedAt: string | null;
  lastError: string | null;
  mailboxCount: number | null;
  emailsSent14d: number | null;
  emailsDelivered14d: number | null;
  emailsBounced14d: number | null;
  emailsComplained14d: number | null;
  bounceRate: number | null;
  complaintRate: number | null;
  deliveryRate: number | null;
  reputationCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DomainStatusCounts {
  total: number;
  verified: number;
  pending: number;
  failed: number;
}

export interface DomainPage {
  items: Domain[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  statusCounts: DomainStatusCounts;
}

export type MailboxStatus = "Active" | "Paused" | "Error";
export type MailboxWarmupStage = "New" | "Ramping" | "Steady State" | "Paused";
export type MailboxReputationStatus = "Healthy" | "Watch" | "At Risk";

export interface Mailbox {
  id: number;
  domainId: number;
  domain: string;
  domainStatus: Domain["status"];
  domainBounceRate: number | null;
  domainComplaintRate: number | null;
  email: string;
  localPart: string;
  displayName: string | null;
  status: MailboxStatus;
  dailyLimit: number;
  sentToday: number;
  warmupStage: MailboxWarmupStage;
  reputationStatus: MailboxReputationStatus;
  lastSentAt: string | null;
  lastCheckedAt: string | null;
  warmupStrategyId: number | null;
  warmupStrategyName: string | null;
  warmupStartedAt: string | null;
  warmupLastTickAt: string | null;
  warmupLastAction: string | null;
  createdAt: string;
  updatedAt: string;
  campaignSentToday: number;
  warmupDeliverability7d: number | null;
  replyRate7d: number | null;
  bounceRate3d: number | null;
  activeCampaigns: string[];
  totalEmailSent: number;
  totalContactedLeads: number;
  newLeadsContacted: number;
  totalCompletedLeads: number;
  replyRateExclOoo7d: number | null;
  positiveReplyRate7d: number | null;
}

export interface MailboxStatusCounts {
  total: number;
  active: number;
  paused: number;
  error: number;
}

export interface MailboxPage {
  items: Mailbox[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  statusCounts: MailboxStatusCounts;
}

/** What an action will cost, shown to the user BEFORE they confirm anything that spends money. */
export interface MailboxCostQuote {
  provider: string;
  mailboxCount: number;
  slotsPaid: number;
  slotsUsed: number;
  freeSlots: number;
  coveredByPlan: boolean;
  unitCents: number;
  currentMonthlyCents: number;
  newMonthlyCents: number;
  monthlyIncreaseCents: number;
  dueTodayCents: number;
  renewalDate: string | null;
  currency: string;
  summary: string;
}

export interface MailboxCreateResult {
  email: string;
  status: string;
  record?: Mailbox;
  error?: string;
}

// The app-native per-mailbox inbox (not a real IMAP/SMTP mailbox) —
// see PlusVibe-Plan.md 1B and the `messages` table.
export interface MailboxInboxMessage {
  id: number;
  mailboxId: number;
  direction: "outbound" | "inbound";
  campaignId: number | null;
  campaignLeadId: number | null;
  threadId: string;
  messageId: string | null;
  inReplyTo: string | null;
  fromAddress: string;
  toAddress: string;
  subject: string | null;
  bodyText: string | null;
  bodyHtml: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface MailboxInboxPage {
  items: MailboxInboxMessage[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// The unified inbox — one screen across every mailbox, see PlusVibe-Plan.md section 7 / 1D.
export interface InboxThread {
  mailboxId: number;
  mailboxEmail: string;
  mailboxDisplayName: string | null;
  threadId: string;
  campaignId: number | null;
  campaignName: string | null;
  lastDirection: "outbound" | "inbound";
  fromAddress: string;
  toAddress: string;
  subject: string | null;
  preview: string;
  unreadCount: number;
  lastMessageAt: string;
}

export interface InboxThreadPage {
  items: InboxThread[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  totalUnreadThreads: number;
}

export interface InboxAiDraft {
  id: number;
  body: string;
  subject: string | null;
  confidence: number;
  generatedBy: string;
}

export interface InboxThreadDetail {
  aiDraft: InboxAiDraft | null;
  mailbox: { id: number; email: string; displayName: string | null };
  leadEmail: string;
  leadName: string | null;
  messages: MailboxInboxMessage[];
}

export interface WarmupSafetyTier {
  key: "wrong" | "very-wrong" | "extremely-wrong";
  label: string;
  description: string;
  action: "decrement" | "stop";
  amount: number;
}

export interface WarmupStrategy {
  id: number;
  name: string;
  description: string | null;
  startDailyLimit: number;
  steadyStateDailyLimit: number;
  incrementPerStage: number;
  stageDurationDays: number;
  safetyTiers: WarmupSafetyTier[];
  isAiGenerated: boolean;
  aiRationale: string | null;
  assignedMailboxCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WarmupSummary {
  inWarmup: number;
  atSteadyState: number;
  avgProgress: number;
  activeStrategies: number;
}

// The always-on warmup lane's shared, single-use lead pool. See PlusVibe-Plan.md 1E.
export interface WarmupPoolStats {
  campaignId: number;
  available: number;
  used: number;
  suppressed: number;
  failed: number;
  total: number;
}

export interface WarmupPoolAddResult {
  added: number;
  skippedSuppressed: number;
  skippedAlreadyInPool: number;
  totalRows?: number;
  invalidCount?: number;
}

export interface WarmupTarget {
  all?: boolean;
  domain?: string;
  mailboxIds?: number[];
}

export interface AiRampWeeklyStage {
  label: string;
  range: string;
}

export interface AiRampSchedule {
  startDailyLimit: number;
  steadyStateDailyLimit: number;
  incrementPerStage: number;
  stageDurationDays: number;
  weeklySchedule: AiRampWeeklyStage[];
  rationale: string | null;
}

export interface MailerCampaign {
  id: number;
  linkedinEnabled?: boolean;
  linkedinStatus?: string | null;
  emailEnabled?: boolean;
  callEnabled?: boolean;
  callStatus?: string | null;
  /** Set when the campaign was saved but its calls could not start. */
  callError?: string | null;
  name: string;
  status: "Active" | "Paused" | "Draft" | "Completed";
  mailboxCount: number;
  sentToday: number;
  sentTotal: number;
  replyRate: number;
  bounceRate: number;
  startedAt: string;
  leadsCount: number;
  contactedCount: number;
  contactedPercent: number;
  replyCount: number;
  positiveReplyRate: number | null;
  openTrackingSupported: boolean;
  totalSequenceEmails: number;
}

export interface ReputationTrendPoint {
  date: string;
  sentVolume: number;
  bounceRate: number;
  complaintRate: number;
}

export interface CampaignPage {
  items: MailerCampaign[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CampaignFollowUpPayload {
  delayDays: number;
  body: string;
}

export interface ParsedLead {
  email: string;
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
  role: string | null;
  phone: string | null;
  website?: string | null;
  linkedinUrl?: string | null;
  location?: string | null;
  raw: Record<string, unknown>;
}

export interface LeadFileParseResult {
  headers: string[];
  fieldMap: Partial<Record<"email" | "fullName" | "firstName" | "lastName" | "company" | "role" | "phone", string>>;
  totalRows: number;
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
  leads: ParsedLead[];
}

export interface CampaignLead {
  id: number;
  email: string;
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
  role: string | null;
  phone: string | null;
  status: "Pending" | "Sent" | "Replied" | "Bounced";
  raw: Record<string, unknown>;
  createdAt: string;
}

export interface CampaignLeadsPage {
  items: CampaignLead[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** A saved campaign as the edit screen sees it. */
export interface CampaignDetail {
  id: number;
  linkedinEnabled: boolean;
  linkedinStatus: string | null;
  emailEnabled: boolean;
  callEnabled: boolean;
  callStatus: string | null;
  name: string;
  objective: string;
  status: "Active" | "Paused" | "Draft" | "Completed";
  subject: string;
  body: string;
  followUps: CampaignFollowUpPayload[];
  mailboxMode: "all" | "specific";
  mailboxIds: number[];
  dailyLimitOverride: number | null;
  sendingDays: string[];
  windowStart: string;
  windowEnd: string;
  timezone: string;
  aiAgentId: number | null;
  humanReviewRequired: boolean;
  /** Where this campaign's positive leads go in GoHighLevel; null = the workspace's default destinations. */
  ghl: CampaignGhlMapping | null;
  sentTotal: number;
  leadCounts: { total: number; Pending: number; Sent: number; Replied: number; Bounced: number; Suppressed: number; Failed: number };
}

export interface CampaignGhlMapping {
  locationId: string;
  locationName: string | null;
  pipelineId: string;
  pipelineName: string | null;
  stageId: string;
  stageName: string | null;
}

export type CampaignUpdatePayload = Partial<Omit<CampaignCreatePayload, "leads" | "leadSource" | "saveToLibrary">> & {
  status?: "Active" | "Paused";
  /** Pick the GHL destination, or null to clear it. */
  ghl?: { locationId: string; pipelineId: string; stageId: string } | null;
};

export interface CampaignCreatePayload {
  name: string;
  /** Omitted means email only. */
  channels?: { email: boolean; call: boolean; linkedin?: boolean };
  linkedin?: import("../sv/api/linkedin").LinkedInSettings;
  call?: { agentId: number | null; days: number[]; windowStart: string; windowEnd: string; timezone: string; maxAttempts: number };
  objective?: string;
  subject: string;
  body: string;
  leads?: ParsedLead[];
  /** Leads picked from the lead library: whole lists and/or individual leads (explicit ids or "everything matching this filter"). */
  leadSource?: { listIds?: number[]; contacts?: LeadSelection | null };
  /** File the uploaded leads into the library as part of creating the campaign. */
  saveToLibrary?: { listId?: number; newListName?: string } | null;
  followUps: CampaignFollowUpPayload[];
  mailboxMode: "all" | "specific";
  mailboxIds?: number[];
  dailyLimitOverride?: number | null;
  sendingDays: string[];
  windowStart: string;
  windowEnd: string;
  timezone: string;
  aiAgentId?: number | null;
  humanReviewRequired: boolean;
}

export type WorkspaceType = "organization" | "individual";
export type WorkspaceRole = "owner" | "admin" | "member";

export type PlanLimitKey = "domains" | "mailboxes" | "emails" | "workflows" | "ai_requests";
export type PlanLimitPeriod = "day" | "total";

export interface PlanLimitUsage {
  key: PlanLimitKey;
  label: string;
  limit: number | null;
  period: PlanLimitPeriod;
  used: number;
  remaining: number | null;
  /** When a reached rolling-window limit frees room again (ISO), otherwise null. */
  resets_at?: string | null;
}

export interface WorkspacePlan {
  type: "trial" | "standard";
  trial_started_at: string | null;
  trial_ends_at: string | null;
  days_left: number;
  ended: boolean;
  limits?: PlanLimitUsage[];
}

export interface WorkspaceSummary {
  id: number;
  name: string;
  slug: string;
  type: WorkspaceType;
  status: "active" | "suspended";
  auto_responder_enabled: boolean;
  cold_mailer_enabled: boolean;
  role: WorkspaceRole;
  permissions: { auto_responder: boolean; cold_mailer: boolean };
  plan?: WorkspacePlan;
}

export interface WorkspaceDetail extends WorkspaceSummary {
  platform_ai_enabled: boolean;
  viewingAs: boolean;
  created_at: string;
}

export interface AuthUser {
  id: number;
  first_name: string | null;
  last_name: string | null;
  email: string;
  phone: string | null;
  profile_image: string | null;
  is_verified: boolean | null;
  is_admin_user: boolean;
  created_at: string;
  updated_at: string;
  roles: Array<{
    id: number;
    name: string;
  }>;
  is_super_admin?: boolean;
  workspaces?: WorkspaceSummary[];
  active_workspace_id?: number | null;
  /** False until the person has finished or left the welcome tutorial. Absent on sessions saved before it existed. */
  tutorial_seen?: boolean;
}

export interface ProfileUpdatePayload {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export type ConversationIntent =
  | "Interested"
  | "Question"
  | "Objection"
  | "Meeting Request"
  | "Not Interested"
  | "Human Review";

export interface Metric {
  label: string;
  value: string;
  change: string;
  tone: StatusTone;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  description: string;
  tone: StatusTone;
  createdAt: string;
}

export interface NotificationPage {
  items: NotificationItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AnalyticsSummaryMetric {
  label: string;
  value: number;
  change: string;
  tone: "accent" | "success" | "warning";
  icon: "MessageSquareText" | "Bot" | "UserCheck" | "Target";
}

export interface AnalyticsWeeklyLoopItem {
  day: string;
  date?: string;
  incoming: number;
  sent: number;
  review: number;
}

export interface AnalyticsIntentMixItem {
  label: string;
  value: number;
  count: number;
  color: string;
}

export interface AnalyticsReviewTrigger {
  label: string;
  value: number;
  count: number;
}

export interface AnalyticsTrainingImpact {
  label: string;
  value: string;
  description: string;
  tone: "accent" | "success" | "default";
  icon: "TrendingUp" | "Clock3" | "Target";
}

export interface AnalyticsAgentPerformance {
  agent: string;
  inbox: string;
  replies: number;
  autoSent: string;
  confidence: string;
  meetings: number;
  review: string;
}

export interface AnalyticsOverview {
  range: {
    days?: number;
    preset?: string;
    startDate?: string;
    endDate?: string;
    label: string;
  };
  summary: AnalyticsSummaryMetric[];
  weeklyLoop: AnalyticsWeeklyLoopItem[];
  intentMix: AnalyticsIntentMixItem[];
  reviewTriggers: AnalyticsReviewTrigger[];
  trainingImpact: AnalyticsTrainingImpact[];
  agentPerformance: AnalyticsAgentPerformance[];
}

export interface Conversation {
  id: string;
  lead: string;
  company: string;
  role: string;
  email: string;
  latestMessage: string;
  intent: ConversationIntent;
  agent: string;
  status: string;
  updated: string;
  sentiment: string;
  stage: string;
  interest: string;
  confidence: number;
  recommendation: string;
  messages: Array<{
    from: "prospect" | "ai" | "human";
    sender: string;
    time: string;
    body: string;
  }>;
}

export interface MessageConversationSummary {
  id: string;
  threadId: string;
  lead: string;
  leadEmail: string | null;
  campaignId: string | null;
  campaignName: string;
  assignedAgent: {
    id: number;
    name: string;
    status: string;
  } | null;
  label: string;
  isUnread: boolean;
  hasDraft: boolean;
  latestMessage: string;
  latestMessageId: string | null;
  latestAt: string | null;
  fromEmail: string | null;
  toEmail: string | null;
  subject: string | null;
}

export interface MessageConversationPage {
  items: MessageConversationSummary[];
  nextPageTrail: string | null;
  hasMore: boolean;
}

export interface MessageThreadItem {
  id: string | null;
  replyToId: string | null;
  from: "prospect" | "human";
  sender: string;
  fromEmail: string | null;
  toEmail: string | null;
  subject: string | null;
  timestamp: string;
  preview: string | null;
  bodyText: string;
  bodyHtml: string | null;
  label: string | null;
}

export interface AiResponseDraft {
  id: number;
  threadId: string;
  replyToMessageId: string;
  aiAgentId: number | null;
  campaignId: string | null;
  leadEmail: string | null;
  subject: string | null;
  from: string | null;
  to: string | null;
  body: string;
  confidence: number;
  status: "Pending" | "Approved" | "Rejected" | "Sent";
  generatedBy: string;
  generationError: string | null;
  sentMessageId: string | null;
  updatedAt: string;
}

export interface MessageConversationDetail {
  threadId: string;
  leadEmail: string | null;
  campaign: {
    id: number;
    plusVibeCampaignId: string;
    name: string;
  } | null;
  assignedAgent: {
    id: number;
    name: string;
    status: string;
  } | null;
  messages: MessageThreadItem[];
  aiDraft: AiResponseDraft | null;
}

export interface InboxManager {
  name: string;
  workspace: string;
  status: "Active" | "Paused";
  agent: string;
  autoReply: boolean;
  repliesToday: number;
  humanReview: number;
}

export interface Agent {
  id?: number;
  name: string;
  purpose?: string;
  description?: string | null;
  role?: string;
  persona?: string;
  tone?: string;
  responseStyle?: string;
  companyName?: string;
  website?: string | null;
  industry?: string | null;
  valueProposition?: string | null;
  objective?: string;
  successCriteria?: string | null;
  language?: string;
  autoDetectLanguage?: boolean;
  responseRules?: string | null;
  fallbackMeetingUrl?: string | null;
  meetingDurationMinutes?: number;
  workingHoursStart?: string;
  workingHoursEnd?: string;
  timezone?: string;
  calendarStatus?: "connected" | "revoked" | "error" | null;
  calendarEmail?: string | null;
  salesRules?: string | null;
  safetyRules?: string | null;
  knowledgeSources?: string | null;
  knowledgeSourceIds?: number[];
  trainingExamples?: string | null;
  aiProvider?: string;
  model: string;
  automationMode?: string;
  confidenceThreshold?: number;
  humanReview?: boolean;
  status: "Active" | "Paused" | "Draft" | "Archived";
  inbox?: string | null;
  workspace?: string | null;
  autoReply: boolean;
  updated?: string;
  updatedAt?: string;
  createdAt?: string;
}

export interface CalendarConnection {
  id: number;
  provider: "google";
  googleEmail: string;
  status: "connected" | "revoked" | "error";
  createdAt: string;
}

export interface PlusVibeCampaign {
  id: number;
  plusVibeCampaignId: string;
  name: string;
  status: string | null;
  tags: string[];
  lastLeadSent: string | null;
  lastLeadReplied: string | null;
  assignedAiAgentId: number | null;
  assignedAgent: {
    id: number;
    name: string;
    status: string;
  } | null;
  lastSyncedAt: string;
  updatedAt: string;
}

export interface KnowledgeSourceAgent {
  id: number;
  name: string;
}

export interface KnowledgeItem {
  id: number;
  title: string;
  category: string;
  sourceType: "Text" | "Document" | "URL" | "FAQ";
  owner: string;
  status: "Published" | "Draft" | "Review";
  contentText?: string | null;
  usageGuidance?: string | null;
  sourceUrl?: string | null;
  fileName?: string | null;
  fileMimeType?: string | null;
  fileSize?: number | null;
  fileStoragePath?: string | null;
  chunks: number;
  agents: KnowledgeSourceAgent[];
  lastIndexedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  updated?: string;
}

export interface KnowledgePage {
  items: KnowledgeItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ReviewItem {
  id: string;
  lead: string;
  company: string;
  trigger: string;
  confidence: number;
  status: "Needs Review" | "Edited" | "Approved" | "Paused";
  agent: string;
  age: string;
  draft: string;
}

export interface HumanReviewItem {
  id: number;
  draftId: number;
  threadId: string;
  replyToMessageId: string;
  leadEmail: string | null;
  leadName: string;
  company: string;
  role: string | null;
  workspaceId: string | null;
  workspaceName: string | null;
  campaignId: string | null;
  campaignName: string;
  agentId: number | null;
  agentName: string;
  agentStatus: string | null;
  subject: string | null;
  from: string | null;
  to: string | null;
  triggerMessage: string | null;
  triggerPreview: string | null;
  body: string;
  confidence: number;
  status: "Pending" | "Approved" | "Rejected" | "Sent";
  generatedBy: string;
  generationError: string | null;
  updatedAt: string;
  createdAt: string;
}

export interface HumanReviewPage {
  items: HumanReviewItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Lead {
  id?: string;
  threadId?: string;
  name: string;
  email: string;
  company: string;
  role: string;
  campaign: string;
  campaignId?: string | null;
  intent: ConversationIntent;
  sentiment: string;
  stage: string;
  owner: string;
  updated: string;
  updatedAt?: string;
}

export interface LeadStats {
  totalLeads: number;
  highInterest: number;
  meetingStage: number;
  humanManaged: number;
}

export interface LeadPage {
  items: Lead[];
  stats: LeadStats;
}

export interface ForwardedLeadRecord {
  id: number;
  leadEmail: string | null;
  platform: string;
  destination: string | null;
  status: "Forwarded" | "Failed";
  contactId: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface ForwardedLeadPage {
  items: ForwardedLeadRecord[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TrainingExample {
  id: string;
  prospectMessage: string;
  humanResponse: string;
  intent: string;
  outcome: string;
  quality: "High" | "Medium" | "Low";
  meetingBooked: boolean;
  included: boolean;
  updated: string;
}

export interface EventLogItem {
  timestamp: string;
  event: string;
  workspace: string;
  lead: string;
  conversation: string;
  status: "Success" | "Processing" | "Failed";
  duration: string;
  error?: string;
}

export interface EventLogRecord {
  id: number;
  eventType: string;
  source: string;
  status: "Success" | "Processing" | "Failed" | "Skipped";
  workspaceId: string | null;
  workspaceName: string | null;
  campaignId: string | null;
  campaignName: string | null;
  aiAgentId: number | null;
  aiAgentName: string | null;
  leadEmail: string | null;
  threadId: string | null;
  messageId: string | null;
  draftId: number | null;
  durationMs: number | null;
  errorMessage: string | null;
  metadata: Record<string, unknown>;
  createdBy: number | null;
  createdAt: string;
}

export interface EventLogPage {
  items: EventLogRecord[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AiDebugRun {
  conversation: string;
  lead: string;
  agent: string;
  model: string;
  confidence: number;
  automationDecision: "Auto Send" | "Human Review" | "Paused";
  sections: Array<{
    title: string;
    value: string;
  }>;
}

export interface MaildosoSyncSummary {
  domains: number;
  mailboxesCreated: number;
  mailboxesUpdated: number;
  skipped: Array<{ email: string; reason: string }>;
  warmupAssigned?: number;
}

// ---- Cold Mailer lead library -------------------------------------------------------------------------------------

export interface LeadList {
  id: number;
  name: string;
  description: string | null;
  contactCount: number;
  createdAt: string;
  updatedAt: string;
  lastAddedAt: string | null;
}

export interface LibraryLead {
  id: number;
  listId: number;
  listName: string;
  email: string;
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
  role: string | null;
  phone: string | null;
  location: string | null;
  website: string | null;
  linkedinUrl: string | null;
  raw: Record<string, unknown>;
  status: "Active" | "Suppressed";
  suppressionReason: string | null;
  campaignCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryLeadDetail extends LibraryLead {
  campaigns: { id: number; name: string; campaignStatus: string; leadStatus: string; sentAt: string | null }[];
  lists: { id: number; name: string }[];
}

export interface Paged<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type LeadStatusFilter = "" | "active" | "suppressed";
export type LeadSort = "newest" | "oldest" | "email" | "name" | "company";

export interface LeadFilter {
  search?: string;
  listId?: number | null;
  status?: LeadStatusFilter;
}

/** Either explicit lead ids, or "all leads matching `filter`" minus `excludeIds` (so selecting every result never sends every id). */
export interface LeadSelection {
  ids?: number[];
  filter?: LeadFilter;
  excludeIds?: number[];
}

export interface LeadLibraryStats {
  totalLists: number;
  totalLeads: number;
  uniqueEmails: number;
  addedLast7Days: number;
  suppressed: number;
}

export interface LeadImportResult {
  list: { id: number; name: string };
  totalRows: number;
  added: number;
  alreadyInList: number;
  invalid: number;
  duplicatesInFile: number;
  headers: string[];
  fieldMap: Record<string, string>;
}

export interface LeadSelectionSummary {
  leads: number;
  uniqueEmails: number;
  suppressed: number;
  sendable: number;
}
