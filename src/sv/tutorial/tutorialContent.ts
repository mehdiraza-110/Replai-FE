// Everything the tutorial says, in one place. The intro is a few short slides on what SendVybe does; the tour then points
// at the real sidebar items and buttons. A tour step whose element is not on the page is shown centered, not skipped.

export type SceneId = "send" | "reply" | "leads" | "ask";

export interface IntroSlide {
  id: SceneId;
  title: string;
  body: string;
}

export const INTRO_SLIDES: IntroSlide[] = [
  {
    id: "send",
    title: "Cold email that runs itself",
    body: "Connect your sending domains and inboxes, and SendVybe warms them up and sends your campaigns inside the hours you choose.",
  },
  {
    id: "reply",
    title: "Replies drafted for you",
    body: "When a lead answers, the AI drafts the reply from what you have told it about your business. You review it before it goes out.",
  },
  {
    id: "leads",
    title: "Every lead in one place",
    body: "People who reply, book or show interest land in your CRM, with their history, so you always know who to follow up with next.",
  },
  {
    id: "ask",
    title: "Ask the AI for the rest",
    body: "Ask for a growth plan, market research or an offer, or ask a question in plain words. Press Ctrl K any time to jump anywhere.",
  },
];

export type ChapterId = "start" | "crm" | "outreach" | "tools" | "finish";

export const CHAPTERS: { id: ChapterId; title: string; summary: string }[] = [
  { id: "start", title: "Find your way around", summary: "The dashboard and the Ask AI button." },
  { id: "crm", title: "CRM and leads", summary: "Tasks, deals and the people you are talking to." },
  { id: "outreach", title: "Outreach", summary: "Campaigns, the AI SDR inbox and the replier." },
  { id: "tools", title: "Tools", summary: "Integrations and where to change your settings." },
  { id: "finish", title: "Come back any time", summary: "Where to replay this tutorial." },
];

export interface TourStep {
  id: string;
  chapter: ChapterId;
  /** CSS selector of the element to highlight. If it is not on the page the step is shown centered, without a highlight. */
  target: string;
  /** Page (path under the app root) to open first. */
  route?: string;
  placement?: "right" | "bottom" | "left" | "top";
  title: string;
  body: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: "dashboard",
    chapter: "start",
    target: "#nav-dashboard",
    route: "/dashboard",
    placement: "right",
    title: "Dashboard",
    body: "Start here each day. It shows how your sending is doing and what needs your attention.",
  },
  {
    id: "ask-ai",
    chapter: "start",
    target: '[data-tour="ask-ai"]',
    placement: "bottom",
    title: "Ask AI from any page",
    body: "Open the AI consultant to ask a question or get help with a plan, without leaving what you are doing.",
  },
  {
    id: "crm",
    chapter: "crm",
    target: "#nav-crm",
    route: "/crm/tasks",
    placement: "right",
    title: "CRM",
    body: "Tasks, deals, appointments and people in one place. Use the tabs along the top to move between them.",
  },
  {
    id: "leads",
    chapter: "crm",
    target: "#nav-leads",
    route: "/leads",
    placement: "right",
    title: "Leads",
    body: "Your lead lists. Import people here, then use them in a campaign.",
  },
  {
    id: "campaigns",
    chapter: "outreach",
    target: "#nav-cold-email-campaign-agent",
    route: "/cold-email-campaign-agent",
    placement: "right",
    title: "Cold Email Agent",
    body: "Create and monitor campaigns, and manage the inboxes they send from.",
  },
  {
    id: "ai-sdr",
    chapter: "outreach",
    target: "#nav-ai-sdr",
    route: "/ai-sdr",
    placement: "right",
    title: "AI SDR Inbox",
    body: "Replies from your leads arrive here, with an AI draft ready to review and send.",
  },
  {
    id: "replier",
    chapter: "outreach",
    target: "#nav-replier",
    route: "/replier",
    placement: "right",
    title: "Replier",
    body: "Set up the agents that answer inbound leads, and review what they have been doing.",
  },
  {
    id: "integrations",
    chapter: "tools",
    target: "#nav-integrations",
    route: "/integrations",
    placement: "right",
    title: "Integrations",
    body: "Connect the other tools you use. You can disconnect them at any time.",
  },
  {
    id: "settings",
    chapter: "tools",
    target: "#nav-settings",
    placement: "right",
    title: "Settings",
    body: "Your profile, workspace, members, billing and how the AI agents behave all live here.",
  },
  {
    id: "tutorial",
    chapter: "finish",
    target: "#nav-tutorial",
    route: "/tutorial",
    placement: "right",
    title: "Come back any time",
    body: "This tutorial lives here. Replay the introduction, or start the tour from any topic.",
  },
];

export function chaptersFor(steps: TourStep[]) {
  return CHAPTERS.map((c) => ({ ...c, steps: steps.filter((s) => s.chapter === c.id) })).filter((c) => c.steps.length > 0);
}
