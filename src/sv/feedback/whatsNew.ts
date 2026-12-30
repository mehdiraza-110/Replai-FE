import { useSyncExternalStore } from "react";

/** The release version baked in at build time from the VERSION file. */
export const APP_VERSION = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "dev";

export interface ReleaseNote { version: string; title: string; items: { title: string; detail?: string }[] }

/** Newest first. Add an entry whenever a release ships something people can see; its version must match the VERSION file. */
export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: "1.0.0.4",
    title: "Run calls from the Calling page",
    items: [
      { title: "Start calls on any campaign", detail: "Pick a campaign, including one already sending email, choose the agent and hours, and start, pause or stop calls." },
      { title: "Edit agent prompts", detail: "Read and change what each AI agent says." },
      { title: "Call totals", detail: "Calls made, answered and talk time across your campaigns." },
    ],
  },
  {
    version: "1.0.0.3",
    title: "Calling and LinkedIn in the sidebar",
    items: [{ title: "Open Calling and LinkedIn under Outreach", detail: "Set up your call numbers and agents, and your LinkedIn account, without going through Settings." }],
  },
  {
    version: "1.0.0.2",
    title: "Call campaigns",
    items: [
      { title: "Call your leads from a campaign", detail: "Choose Calls, on its own or with Email, when you create a campaign. An AI agent calls the leads that have a phone number." },
      { title: "Follow every call", detail: "The Calls tab on a campaign shows each call's status, transcript and summary." },
      { title: "Set up calling first", detail: "Add your agent and phone number under Settings, Calling." },
    ],
  },
  {
    version: "1.0.0.1",
    title: "Support tickets",
    items: [
      { title: "Report a problem from any page", detail: "The Ticket button at the bottom right lets you write a message, record a voice message, or record your screen with your voice." },
      { title: "Follow the reply in Support", detail: "Open Support in the sidebar to see your tickets. A badge and a short notice tell you when the team replies or changes the status." },
      { title: "Release version", detail: "The version number at the bottom of the sidebar opens this list." },
    ],
  },
];

// A tiny external store, so the sidebar label and the dialog share one open/closed state.
let open = false;
const listeners = new Set<() => void>();
export const setWhatsNewOpen = (next: boolean) => { open = next; listeners.forEach((l) => l()); };
export const useWhatsNewOpen = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => open);

export const SEEN_KEY = "whats-new-seen-version";
const seenKey = (userId?: number | string) => `${SEEN_KEY}:${userId ?? "anon"}`; // per user, so a shared browser still shows it to each person
export function hasSeenCurrent(userId?: number | string) {
  try { return localStorage.getItem(seenKey(userId)) === APP_VERSION; } catch { return false; } // blocked storage: it shows again next load
}
export function markSeenCurrent(userId?: number | string) {
  try { localStorage.setItem(seenKey(userId), APP_VERSION); } catch { /* ignore */ }
}
