import { CreditCard, Mail, MessageCircleQuestion, Send, UserCog, Users, Bot, type LucideIcon } from "lucide-react";

export interface SupportIssue { id: string; label: string; answer: string[] }
export interface SupportTopic { id: string; label: string; hint: string; icon: LucideIcon; issues: SupportIssue[] }

/** Guided options shown before the AI joins. Each answer ends with "Did this solve it?"; "No" opens the AI chat. */
export const SUPPORT_TOPICS: SupportTopic[] = [
  {
    id: "inboxes", label: "Email accounts & domains", hint: "Connecting, DNS, warm-up", icon: Mail,
    issues: [
      { id: "dns", label: "My domain's DNS isn't verifying", answer: ["DNS changes can take from a few minutes up to 24 hours to spread.", "Open Cold Email Agent > Email Accounts, open the domain and compare each record (SPF, DKIM, DMARC, MX) with what your DNS provider shows. Check for typos, a trailing dot, or a duplicate record.", "If you changed nameservers recently, wait and check again later."] },
      { id: "warmup", label: "Why is my inbox still warming up?", answer: ["New inboxes are warmed up before they send at full volume. This protects your sender reputation and usually takes a few weeks.", "While warming up, daily sending limits stay low. You can follow the status on each inbox in Cold Email Agent > Email Accounts."] },
      { id: "connect", label: "I can't connect my own inbox", answer: ["Check that the email and password (or app password) are correct and that SMTP/IMAP access is enabled for the mailbox.", "For Google and Microsoft accounts you normally need an app password or admin approval. Then try connecting again from Email Accounts."] },
    ],
  },
  {
    id: "campaigns", label: "Campaigns", hint: "Not sending, spam, editing", icon: Send,
    issues: [
      { id: "notsending", label: "My campaign isn't sending", answer: ["A campaign only sends when it has at least one active inbox, leads that were not contacted yet, and the current time is inside its sending schedule and time zone.", "Check that the campaign is not paused, that its inboxes are connected and not still warming up, and that you did not hit the daily limit of an inbox.", "Also check Settings > Billing in case a plan limit or the trial has ended."] },
      { id: "spam", label: "My emails land in spam", answer: ["Make sure SPF, DKIM and DMARC are verified on the sending domain and that inboxes have finished warming up.", "Keep daily volume low per inbox, avoid links and images in the first email, remove spammy words, and clean your lead list of invalid addresses."] },
      { id: "edit", label: "How do I edit or pause a campaign?", answer: ["Open Cold Email Agent, pick the campaign, and use the status control to pause or resume it. You can edit the sequence and schedule from the campaign page; changes apply to emails that have not been sent yet."] },
    ],
  },
  {
    id: "leads", label: "Leads & CRM", hint: "Importing and managing leads", icon: Users,
    issues: [
      { id: "import", label: "How do I import leads?", answer: ["Go to Leads and choose the import option, upload a CSV with an email column, then map the other columns (first name, company, and so on).", "Rows without a valid email address are skipped."] },
      { id: "limit", label: "I hit a leads or credits limit", answer: ["Your plan includes a number of leads and AI requests. See Settings > Billing for your usage and limits, and to move to a bigger plan."] },
    ],
  },
  {
    id: "ai", label: "AI SDR & Replier", hint: "AI replies, AI keys", icon: Bot,
    issues: [
      { id: "noreply", label: "The AI isn't replying to prospects", answer: ["Check that the agent is switched on and its mode allows auto-replies (otherwise drafts wait for your review in AI SDR Inbox).", "Make sure the workspace has a working AI key under AI Keys, or that platform AI is enabled, and that you have AI requests left in Settings > Billing."] },
      { id: "key", label: "My AI key shows an error", answer: ["Open AI Keys, remove the key and add it again, making sure it is the right provider and has billing enabled with the provider.", "Never share your key in a ticket; we will not ask for it."] },
    ],
  },
  {
    id: "billing", label: "Billing & plan", hint: "Trial, limits, upgrades", icon: CreditCard,
    issues: [
      { id: "trial", label: "My trial ended", answer: ["When a trial ends, data and tools are locked until a plan is active. Your data is kept. Go to Settings > Billing to choose a plan, or contact us if you need more time."] },
      { id: "upgrade", label: "How do I change my plan?", answer: ["Open Settings > Billing. You can see your current usage and change the plan there. Only workspace owners and admins can change billing."] },
    ],
  },
  {
    id: "account", label: "Account & team", hint: "Password, members, roles", icon: UserCog,
    issues: [
      { id: "invite", label: "How do I invite a teammate?", answer: ["Go to Settings > Members, choose to invite, enter their email and pick a role. They get an email with a link to join your workspace."] },
      { id: "password", label: "I want to change my password", answer: ["Open Settings > Security. Enter your current password and a new one. If you forgot it, use the forgot password link on the sign-in page."] },
    ],
  },
  { id: "other", label: "Something else", hint: "Talk to the AI assistant", icon: MessageCircleQuestion, issues: [] },
];
