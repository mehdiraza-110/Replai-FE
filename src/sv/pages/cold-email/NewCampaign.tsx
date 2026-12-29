import { settingsApi } from "../../api/settings";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, Contact, FileUp, Library, Mail, Phone, Plus, Sparkles, Trash2, Upload } from "lucide-react";
import { RichTextEditor } from "../../../components/ui/RichTextEditor";
import { campaignService, mailboxService } from "../../../services/api";
import { leadLibraryService } from "../../../services/leadLibraryApi";
import type { LeadFileParseResult, LeadList, Mailbox } from "../../../types";
import { sequenceApi } from "../../api/campaigns";
import { useSvTitle } from "../../layout/chrome";
import { svPath } from "../../nav";
import { Badge, Button, Card, Checkbox, Field, Menu } from "../../ui";
import { DAYS, errorText, MERGE_VARIABLES } from "./shared";
import { callingApi, type CallAgent, type CallingStatus, type CallSettings } from "../../api/calling";
import { AgentModal } from "../calling/AgentModal";
import { linkedInApi, type LinkedInConnection, type LinkedInSettings } from "../../api/linkedin";
import { defaultLinkedInSettings, hasSearch, LinkedInStep } from "../linkedin/LinkedInStep";
import { CallScheduleFields, defaultCallSettings } from "../calling/CallScheduleFields";

interface StepDraft { key: number; delayDays: number; body: string }
/** What is autosaved. Keys are merged server-side, so only the ones that changed are sent. */
interface Draft {
  name: string; leadMode: LeadMode; parsed: LeadFileParseResult | null; listIds: number[];
  seqMode: "ai" | "own"; audience: string; generated: boolean; subject: string; body: string; followUps: StepDraft[];
  chosenBoxes: number[]; days: string[]; windowStart: string; windowEnd: string; timezone: string; launch: boolean;
  channels: Channels; callSettings: CallSettings; linkedinSettings: LinkedInSettings;
}
interface Channels { email: boolean; call: boolean; linkedin: boolean }
type LeadMode = "upload" | "library" | "find";
type StepKey = "name" | "leads" | "sequence" | "calls" | "linkedin" | "accounts";

/** Must match the server (routes/v1/campaign.routes.js) and the proxy in front of it. */
const LEAD_FILE_MAX_MB = 25;
const STEP_LABEL: Record<StepKey, string> = { name: "Name", leads: "Leads", sequence: "Sequence", calls: "Calls", linkedin: "LinkedIn", accounts: "Email accounts" };

function OptionCard({ selected, icon: Icon, title, body, onClick, disabled }: { selected: boolean; icon: typeof Sparkles; title: string; body: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className={`sv-option${selected ? " is-selected" : ""}`} aria-pressed={selected} disabled={disabled} onClick={onClick}>
      <Icon className="sv-icon" style={{ width: 22, height: 22 }} aria-hidden />
      <strong>{title}</strong>
      <span>{body}</span>
    </button>
  );
}

export function NewCampaign() {
  useSvTitle([{ label: "Cold Email Agent" }, { label: "Create Campaign" }]);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const requested = Math.min(Math.max(Number(params.get("step")) || 1, 1), 6);

  // step 1
  const [name, setName] = useState("");
  const [channels, setChannels] = useState<Channels>({ email: true, call: false, linkedin: false });
  const [linkedin, setLinkedin] = useState<LinkedInConnection | null>(null);
  const [linkedinSettings, setLinkedinSettings] = useState<LinkedInSettings>(defaultLinkedInSettings);
  // calls
  const [calling, setCalling] = useState<CallingStatus | null>(null);
  const [agents, setAgents] = useState<CallAgent[]>([]);
  const [agentOpen, setAgentOpen] = useState(false);
  const [callSettings, setCallSettings] = useState<CallSettings>(defaultCallSettings);
  // step 2
  const [leadMode, setLeadMode] = useState<LeadMode>("upload");
  const [parsed, setParsed] = useState<LeadFileParseResult | null>(null);
  const [lists, setLists] = useState<LeadList[]>([]);
  const [listIds, setListIds] = useState<Set<number>>(new Set());
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // step 3
  const [seqMode, setSeqMode] = useState<"ai" | "own">("own");
  const [audience, setAudience] = useState("");
  const [generated, setGenerated] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [followUps, setFollowUps] = useState<StepDraft[]>([]);
  const [nextKey, setNextKey] = useState(1);
  const [editorKey, setEditorKey] = useState(0);
  const subjectRef = useRef<HTMLInputElement>(null);
  // step 4
  const [mailboxes, setMailboxes] = useState<Mailbox[]>([]);
  const [chosenBoxes, setChosenBoxes] = useState<Set<number>>(new Set());
  const [days, setDays] = useState<string[]>(["Mon", "Tue", "Wed", "Thu", "Fri"]);
  const [windowStart, setWindowStart] = useState("09:00");
  const [windowEnd, setWindowEnd] = useState("17:00");
  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  const [launch, setLaunch] = useState(true);
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);
  const [error, setError] = useState("");

  // Autosave: the whole wizard is kept on the server as a draft, so closing the tab (or another device) resumes here.
  const [draftReady, setDraftReady] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const saved = useRef<Record<string, string>>({});
  const urlStep = useRef(params.get("step"));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [ws, page, boxes, draft] = await Promise.all([
        settingsApi.workspace().catch(() => null),
        leadLibraryService.listLists({ limit: 100 }).catch(() => null),
        mailboxService.listAll().catch(() => null),
        campaignService.getDraft().catch(() => null),
      ]);
      if (cancelled) return;
      // Defaults first (workspace schedule, every active mailbox), then whatever the draft remembers on top.
      if (ws?.coldEmailConfigured) {
        const sch = ws.coldEmail.schedule;
        setDays(sch.days); setWindowStart(sch.from); setWindowEnd(sch.to); setTimezone(sch.timezone);
      }
      if (page) setLists(page.items);
      if (boxes) { setMailboxes(boxes); setChosenBoxes(new Set(boxes.filter((m) => m.status === "Active").map((m) => m.id))); }
      const d = (draft?.data ?? null) as Partial<Draft> | null;
      if (d) {
        if (typeof d.name === "string") setName(d.name);
        if (d.leadMode === "upload" || d.leadMode === "library" || d.leadMode === "find") setLeadMode(d.leadMode);
        if (d.parsed) setParsed(d.parsed);
        if (Array.isArray(d.listIds)) setListIds(new Set(d.listIds));
        if (d.seqMode === "ai" || d.seqMode === "own") setSeqMode(d.seqMode);
        if (typeof d.audience === "string") setAudience(d.audience);
        if (typeof d.generated === "boolean") setGenerated(d.generated);
        if (typeof d.subject === "string") setSubject(d.subject);
        if (typeof d.body === "string") setBody(d.body);
        if (Array.isArray(d.followUps)) { setFollowUps(d.followUps); setNextKey(d.followUps.reduce((m, f) => Math.max(m, f.key + 1), 0)); }
        if (Array.isArray(d.chosenBoxes)) setChosenBoxes(new Set(d.chosenBoxes));
        if (Array.isArray(d.days)) setDays(d.days);
        if (typeof d.windowStart === "string") setWindowStart(d.windowStart);
        if (typeof d.windowEnd === "string") setWindowEnd(d.windowEnd);
        if (typeof d.timezone === "string") setTimezone(d.timezone);
        if (typeof d.launch === "boolean") setLaunch(d.launch);
        if (d.channels) setChannels(d.channels);
        if (d.linkedinSettings) setLinkedinSettings(d.linkedinSettings);
        if (d.callSettings) setCallSettings(d.callSettings);
        setEditorKey((k) => k + 1);
        // What the server already has, so the first autosave does not re-send it (the lead list can be large).
        for (const [k, v] of Object.entries(d)) saved.current[k] = JSON.stringify(v);
        if (!urlStep.current && draft?.step) setParams({ step: String(draft.step) }, { replace: true });
        setSavedAt(new Date(draft!.updatedAt));
      }
      setDraftReady(true);
    })();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    callingApi.status().then((next) => {
      setCalling(next);
      if (next.enabled) return callingApi.agents().then(setAgents);
      setChannels((c) => ({ ...c, call: false, email: c.email || !c.linkedin }));
      return undefined;
    }).catch((caught) => setError(errorText(caught)));
    linkedInApi.status().then((next) => {
      setLinkedin(next);
      // A draft can remember LinkedIn after the account was disconnected.
      if (!next.connected) setChannels((c) => (c.linkedin ? { ...c, linkedin: false, email: c.email || !c.call } : c));
    }).catch(() => undefined);
  }, []);

  const snapshot: Draft = { channels, callSettings, linkedinSettings, name, leadMode, parsed, listIds: Array.from(listIds), seqMode, audience, generated, subject, body, followUps, chosenBoxes: Array.from(chosenBoxes), days, windowStart, windowEnd, timezone, launch };
  const pending = useRef({ snapshot, step: 1 });
  const flush = (keepalive = false) => {
    const { snapshot: snap, step: st } = pending.current;
    const changed: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(snap)) {
      const json = JSON.stringify(v ?? null);
      if (saved.current[k] !== json) changed[k] = v ?? null;
    }
    if (!Object.keys(changed).length && saved.current.__step === String(st)) return;
    // Nothing worth keeping yet: do not create an empty draft just because the page was opened.
    if (!Object.keys(saved.current).length && !snap.name.trim() && !snap.parsed && !snap.listIds.length && !snap.subject.trim()) return;
    const sent = { ...saved.current };
    for (const [k, v] of Object.entries(changed)) saved.current[k] = JSON.stringify(v);
    saved.current.__step = String(st);
    campaignService.saveDraft({ step: st, data: changed }, { keepalive }).then(() => setSavedAt(new Date())).catch(() => { saved.current = sent; });
  };
  const flushRef = useRef(flush);
  flushRef.current = flush;

  const { email: emails, call: calls, linkedin: onLinkedIn } = channels;
  // Only LinkedIn can find its own people.
  const finding = leadMode === "find" && onLinkedIn && !emails && !calls;
  const hasLeads = finding || (leadMode === "library" ? listIds.size > 0 : leadMode === "upload" && (parsed?.validCount ?? 0) > 0);
  const linkedinReady = linkedinSettings.days.length > 0 && linkedinSettings.windowEnd > linkedinSettings.windowStart && (!finding || hasSearch(linkedinSettings));
  const hasSequence = subject.trim().length > 0 && body.replace(/<[^>]*>/g, "").trim().length > 0;
  const steps: StepKey[] = ["name", "leads", ...(emails ? ["sequence" as const] : []), ...(calls ? ["calls" as const] : []), ...(onLinkedIn ? ["linkedin" as const] : []), ...(emails ? ["accounts" as const] : [])];
  const ready: Record<StepKey, boolean> = {
    name: name.trim().length > 0 && (emails || calls || onLinkedIn),
    leads: hasLeads,
    sequence: hasSequence,
    calls: agents.some((a) => a.id === callSettings.agentId) && callSettings.days.length > 0 && callSettings.windowEnd > callSettings.windowStart,
    accounts: chosenBoxes.size > 0 && days.length > 0,
    linkedin: linkedinReady,
  };

  // Deep links to a later step fall back to the first incomplete one, so nothing is created from missing data.
  // Calling settings are still loading on a deep link, so do not bounce off the calls step until they arrive.
  let step = Math.min(requested, steps.length);
  for (let s = 1; s < step; s += 1) if (!ready[steps[s - 1]] && !(steps[s - 1] === "calls" && !calling)) { step = s; break; }
  const current = steps[step - 1];
  const last = step === steps.length;
  pending.current = { snapshot, step };
  useEffect(() => {
    if (!draftReady || creating) return undefined;
    const t = window.setTimeout(() => flushRef.current(), 700);
    return () => window.clearTimeout(t);
  }); // runs after every change; the timer coalesces typing
  useEffect(() => {
    const onHide = () => { if (!creatingRef.current) flushRef.current(true); };
    window.addEventListener("pagehide", onHide);
    return () => { window.removeEventListener("pagehide", onHide); if (!creatingRef.current) flushRef.current(); };
  }, []);
  const go = (next: number) => { setError(""); setParams({ step: String(next) }, { replace: true }); };
  // When the guard sends a deep link back, put the real step in the URL so finishing a step does not skip ahead on its own.
  useEffect(() => {
    if (draftReady && step !== requested) setParams({ step: String(step) }, { replace: true });
  }, [draftReady, step, requested, setParams]);

  async function upload(file: File) {
    // Same cap as the server's, so an oversized file is refused right away instead of after a long upload.
    if (file.size > LEAD_FILE_MAX_MB * 1024 * 1024) { setError(`That file is larger than the ${LEAD_FILE_MAX_MB} MB limit. Split it into smaller files and upload them one at a time.`); return; }
    setUploading(true);
    setError("");
    try {
      setParsed(await campaignService.parseLeadsFile(file));
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setUploading(false);
    }
  }

  async function generate() {
    setGenerating(true);
    setError("");
    try {
      const result = await sequenceApi.generate({ name: name.trim(), audience, steps: 3 });
      const [first, ...rest] = result.steps;
      setSubject(first.subject);
      setBody(first.body);
      setFollowUps(rest.map((step, index) => ({ key: index, delayDays: step.delayDays, body: step.body })));
      setNextKey(rest.length);
      setEditorKey((k) => k + 1);
      setGenerated(true);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setGenerating(false);
    }
  }

  async function discardDraft() {
    if (!window.confirm("Discard this draft and start a new campaign?")) return;
    creatingRef.current = true; // stop autosave from re-creating it while we leave
    await campaignService.deleteDraft().catch(() => undefined);
    window.location.assign(svPath("cold-email-campaign-agent/new"));
  }

  function insertInSubject(key: string) {
    const input = subjectRef.current;
    const token = `{{${key}}}`;
    const start = input?.selectionStart ?? subject.length;
    const end = input?.selectionEnd ?? subject.length;
    setSubject(subject.slice(0, start) + token + subject.slice(end));
  }

  async function create() {
    creatingRef.current = true;
    setCreating(true);
    setError("");
    try {
      const all = chosenBoxes.size === mailboxes.length;
      const created = await campaignService.create({
        name: name.trim(),
        channels,
        ...(onLinkedIn ? { linkedin: linkedinSettings } : {}),
        ...(calls ? { call: callSettings } : {}),
        subject: emails ? subject.trim() : "",
        body: emails ? body : "",
        ...(finding ? {} : leadMode === "library" ? { leadSource: { listIds: Array.from(listIds) } } : { leads: parsed?.leads ?? [] }),
        followUps: !emails ? [] : followUps.filter((f) => f.body.replace(/<[^>]*>/g, "").trim()).map((f) => ({ delayDays: f.delayDays, body: f.body })),
        mailboxMode: all || !emails ? "all" : "specific",
        mailboxIds: all || !emails ? [] : Array.from(chosenBoxes),
        sendingDays: days,
        windowStart,
        windowEnd,
        timezone,
        humanReviewRequired: false,
        launch,
      } as Parameters<typeof campaignService.create>[0] & { launch: boolean });
      await campaignService.deleteDraft().catch(() => undefined);
      // Saved, but the calls did not start: the Calls tab shows why and can retry.
      navigate(svPath(`cold-email-campaign-agent/${created.id}${created.callError ? "?tab=calls" : ""}`));
    } catch (caught) {
      setError(errorText(caught));
      creatingRef.current = false;
      setCreating(false);
    }
  }

  const zones = useMemo(() => { const list = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : ["UTC"]; return list.includes(timezone) ? list : [timezone, ...list]; }, [timezone]);
  const showEditor = seqMode === "own" || generated;

  return (
    <div className="sv-page" style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <ol className="sv-stepper" aria-label="Progress">
        {steps.map((key, index) => (
          <li key={key} className={`${step === index + 1 ? "is-current" : ""}${step > index + 1 ? " is-done" : ""}`} aria-current={step === index + 1 ? "step" : undefined}>
            <span>{step > index + 1 ? <Check className="sv-icon" aria-hidden /> : index + 1}</span>
            <em>{STEP_LABEL[key]}</em>
          </li>
        ))}
      </ol>

      <Card className="sv-wizard">
        {savedAt ? <p className="sv-hint" style={{ margin: 0, display: "flex", justifyContent: "space-between", gap: 8 }}><span>Draft saved automatically · {savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span><button type="button" className="sv-link" onClick={() => void discardDraft()}>Discard draft</button></p> : null}
        {error ? <p className="sv-banner is-error" role="alert" style={{ margin: 0 }}>{error}</p> : null}

        {current === "name" ? (
          <>
            <div><h2 className="sv-set-title" style={{ fontSize: 18 }}>Give your campaign a name</h2><p className="sv-set-desc">This will be the name of your campaign.</p></div>
            <input className="sv-input" aria-label="Campaign name" placeholder="Enter campaign name" value={name} maxLength={160} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && ready.name && go(2)} autoFocus />
            <p className="sv-set-desc" style={{ margin: 0 }}>How should this campaign reach your leads? Pick one or more.</p>
            <div className="sv-options" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
              <OptionCard selected={emails} icon={Mail} title="Email" body="Send an email sequence" onClick={() => setChannels({ ...channels, email: !emails })} />
              <OptionCard selected={calls} icon={Phone} title="Calls" body={calling && !calling.enabled ? "Not available yet" : "An AI agent phones each lead"} disabled={!calling?.enabled} onClick={() => setChannels({ ...channels, call: !calls })} />
              <OptionCard selected={onLinkedIn} icon={Contact} title="LinkedIn" body={linkedin?.connected ? "Connect and message people" : linkedin && !linkedin.enabled ? "Not available yet" : "Connect your account first"} disabled={!linkedin?.connected} onClick={() => setChannels({ ...channels, linkedin: !onLinkedIn })} />
            </div>
            {linkedin?.enabled && !linkedin.connected ? <p className="sv-hint" style={{ margin: 0 }}>To use LinkedIn, <Link to={svPath("settings/linkedin")} style={{ textDecoration: "underline" }}>connect your account</Link>. Your draft is kept.</p> : null}
          </>
        ) : null}

        {current === "leads" ? (
          <>
            <div><h2 className="sv-set-title" style={{ fontSize: 18 }}>Select your leads</h2><p className="sv-set-desc">Upload a CSV, or use leads you already saved in your lead library.</p></div>
            <div className="sv-options" style={onLinkedIn && !emails && !calls ? { gridTemplateColumns: "repeat(3, minmax(0, 1fr))" } : undefined}>
              <OptionCard selected={leadMode === "upload"} icon={Upload} title="Upload your own" body="Upload a CSV file of leads" onClick={() => setLeadMode("upload")} />
              <OptionCard selected={leadMode === "library"} icon={Library} title="Lead library" body="Pick lists you saved earlier" onClick={() => setLeadMode("library")} disabled={lists.length === 0} />
              {onLinkedIn && !emails && !calls ? <OptionCard selected={finding} icon={Contact} title="Find on LinkedIn" body="Search by title, place and industry" onClick={() => setLeadMode("find")} /> : null}
            </div>
            {lists.length === 0 ? <p className="sv-hint">Your lead library is empty. Add leads on the <Link to={svPath("leads")} style={{ textDecoration: "underline" }}>Leads page</Link>, or upload a CSV here for this campaign.</p> : null}
            {leadMode === "upload" ? (
              <>
                <button type="button" className="sv-drop" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  <FileUp className="sv-icon" style={{ width: 24, height: 24 }} aria-hidden />
                  <strong>{uploading ? "Reading your file…" : parsed ? "Choose a different CSV" : "Choose a .CSV file"}</strong>
                  <span>Needs an email column{calls ? ", and a phone column with country codes for calling" : ""}. Name, company and role are used to personalize. Up to 20,000 leads and {LEAD_FILE_MAX_MB} MB per file.</span>
                </button>
                <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); event.target.value = ""; }} />
                {parsed ? (
                  <div className="sv-banner is-ok" role="status">
                    <Check className="sv-icon" aria-hidden />
                    <span><b>{parsed.validCount.toLocaleString()}</b> valid lead{parsed.validCount === 1 ? "" : "s"} found{parsed.invalidCount ? `, ${parsed.invalidCount} invalid` : ""}{parsed.duplicateCount ? `, ${parsed.duplicateCount} duplicate` : ""}. People who unsubscribed or bounced before are skipped automatically.{calls ? ` ${parsed.leads.filter((lead) => lead.phone).length.toLocaleString()} have a phone number.` : ""}</span>
                  </div>
                ) : null}
              </>
            ) : leadMode === "library" ? (
              <div style={{ display: "flex", flexDirection: "column" }}>
                {lists.map((list) => (
                  <label key={list.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: "1px solid var(--ds-border)" }}>
                    <Checkbox checked={listIds.has(list.id)} onChange={(next) => setListIds((current) => { const copy = new Set(current); if (next) copy.add(list.id); else copy.delete(list.id); return copy; })} label={`Use ${list.name}`} />
                    <span style={{ flex: 1, fontWeight: 500 }}>{list.name}</span>
                    <span className="sv-hint">{list.contactCount.toLocaleString()} leads</span>
                  </label>
                ))}
              </div>
            ) : finding ? <p className="sv-hint">You will say who to look for in the LinkedIn step.</p> : <p className="sv-hint">Upload a file or pick a list.</p>}
            {onLinkedIn && !finding ? <p className="sv-hint" style={{ margin: 0 }}>On LinkedIn, only leads with a profile link (a "LinkedIn URL" column) are reached.</p> : null}
          </>
        ) : null}

        {current === "sequence" ? (
          <>
            <div><h2 className="sv-set-title" style={{ fontSize: 18 }}>Create your sequences and write your scripts</h2><p className="sv-set-desc">The first email, then follow-ups that only go to people who have not replied.</p></div>
            <div className="sv-options">
              <OptionCard selected={seqMode === "ai"} icon={Sparkles} title="AI generated" body="Written from your Brain, in three emails" onClick={() => setSeqMode("ai")} />
              <OptionCard selected={seqMode === "own"} icon={Plus} title="Create your own" body="Write the emails yourself" onClick={() => setSeqMode("own")} />
            </div>
            {seqMode === "ai" && !generated ? (
              <>
                <Field label="Who is this campaign for? (optional)" htmlFor="ai-audience"><input id="ai-audience" className="sv-input" placeholder="e.g. General managers of busy restaurants" value={audience} onChange={(event) => setAudience(event.target.value)} maxLength={500} /></Field>
                <p className="sv-hint">The AI writes only from what you put in Settings → Brain and the AI SDR knowledge base. It will not invent facts. You can edit everything before launching.</p>
                <div><Button variant="primary" icon={Sparkles} disabled={generating} onClick={() => void generate()}>{generating ? "Writing your sequence…" : "Generate sequence"}</Button></div>
              </>
            ) : null}
            {showEditor ? (
              <>
                {seqMode === "ai" ? <div><Button size="sm" icon={Sparkles} disabled={generating} onClick={() => void generate()}>{generating ? "Writing…" : "Regenerate"}</Button></div> : null}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>Step 1 <span className="sv-hint">· Initial outreach</span></strong>
                  <Menu className="sv-filter" trigger={<>Variables</>} items={MERGE_VARIABLES.map((v) => ({ label: `${v.label}  {{${v.key}}}`, onSelect: () => insertInSubject(v.key) }))} align="right" label="Insert a variable into the subject" />
                </div>
                <Field label="Subject" htmlFor="wiz-subject"><input id="wiz-subject" ref={subjectRef} className="sv-input" value={subject} onChange={(event) => setSubject(event.target.value)} /></Field>
                <RichTextEditor value={body} onChange={setBody} ariaLabel="First email" variables={MERGE_VARIABLES} resetKey={`body-${editorKey}`} />
                {followUps.map((step2, index) => (
                  <div key={step2.key} style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 8, borderTop: "1px solid var(--ds-border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong>Step {index + 2} <span className="sv-hint">· Follow-up {index + 1}</span></strong>
                      <span className="sv-actions">
                        <label className="sv-hint" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>Wait<input type="number" min={1} max={60} className="sv-input" style={{ width: 64, height: 30 }} aria-label={`Days before follow-up ${index + 1}`} value={step2.delayDays} onChange={(event) => setFollowUps(followUps.map((f) => (f.key === step2.key ? { ...f, delayDays: Math.max(1, Number(event.target.value) || 1) } : f)))} />days</label>
                        <button type="button" className="sv-icon-btn" aria-label={`Remove follow-up ${index + 1}`} onClick={() => setFollowUps(followUps.filter((f) => f.key !== step2.key))}><Trash2 className="sv-icon" aria-hidden /></button>
                      </span>
                    </div>
                    <RichTextEditor value={step2.body} onChange={(html) => setFollowUps((list) => list.map((f) => (f.key === step2.key ? { ...f, body: html } : f)))} ariaLabel={`Follow-up ${index + 1}`} variables={MERGE_VARIABLES} resetKey={`fu-${editorKey}-${step2.key}`} />
                  </div>
                ))}
                <div><Button size="sm" icon={Plus} onClick={() => { setFollowUps([...followUps, { key: nextKey + 100, delayDays: 3, body: "" }]); setNextKey(nextKey + 1); }}>Add follow-up</Button></div>
              </>
            ) : null}
          </>
        ) : null}

        {current === "calls" ? (
          <>
            <div><h2 className="sv-set-title" style={{ fontSize: 18 }}>Set up the calls</h2><p className="sv-set-desc">Choose the agent that calls, and when it may call.</p></div>
            {calling?.blockedReason ? <p className="sv-banner is-error" style={{ margin: 0 }}><span>{calling.blockedReason} <Link to={svPath("settings/calling")} style={{ textDecoration: "underline" }}>Calling settings</Link></span></p> : null}
            <Field label="Call agent" htmlFor="wiz-agent">
              <select id="wiz-agent" className="sv-select" value={callSettings.agentId ?? ""} onChange={(event) => setCallSettings({ ...callSettings, agentId: Number(event.target.value) || null })}>
                <option value="">{agents.length ? "Choose an agent" : "No agents yet"}</option>
                {agents.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.companyName}</option>)}
              </select>
            </Field>
            <div><Button size="sm" icon={Plus} onClick={() => setAgentOpen(true)}>New agent</Button></div>
            <CallScheduleFields value={callSettings} onChange={setCallSettings} />
            <p className="sv-hint">Only call people you are allowed to call. Many places require consent before an automated or AI call, especially to mobile phones.</p>
            <AgentModal open={agentOpen} agent={null} onClose={() => setAgentOpen(false)} onSaved={(saved) => { setAgents((list) => [saved, ...list]); setCallSettings((s) => ({ ...s, agentId: saved.id })); setAgentOpen(false); }} />
          </>
        ) : null}

        {current === "linkedin" ? (
          <>
            <div><h2 className="sv-set-title" style={{ fontSize: 18 }}>Set up LinkedIn</h2><p className="sv-set-desc">A connection request first, then your messages once they accept. Sent from {linkedin?.account?.name ?? "your account"}.</p></div>
            <LinkedInStep value={linkedinSettings} onChange={setLinkedinSettings} mustSearch={finding} />
          </>
        ) : null}

        {current === "accounts" ? (
          <>
            <div><h2 className="sv-set-title" style={{ fontSize: 18 }}>Select email accounts</h2><p className="sv-set-desc">Choose which inboxes send this campaign.</p></div>
            <div className="sv-banner" style={{ background: "var(--ds-frame)", border: "1px solid var(--ds-border)", justifyContent: "space-between" }}>
              <span>{chosenBoxes.size} of {mailboxes.length} selected</span>
              <button type="button" className="sv-link" onClick={() => setChosenBoxes(chosenBoxes.size === mailboxes.length ? new Set() : new Set(mailboxes.map((m) => m.id)))}>{chosenBoxes.size === mailboxes.length ? "Unselect all" : "Select all"}</button>
            </div>
            <div className="sv-boxlist">
              {mailboxes.map((box) => (
                <label key={box.id} className="sv-boxrow">
                  <Checkbox checked={chosenBoxes.has(box.id)} onChange={(next) => setChosenBoxes((current) => { const copy = new Set(current); if (next) copy.add(box.id); else copy.delete(box.id); return copy; })} label={`Use ${box.email}`} />
                  <span style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 500 }}>{box.email}</div><div className="sv-hint">{box.displayName || box.domain}</div></span>
                  <Badge tone={box.status === "Active" ? "green" : "yellow"}>{box.warmupStage}</Badge>
                </label>
              ))}
              {mailboxes.length === 0 ? <p className="sv-hint">No inboxes yet. Add inboxes first, then come back.</p> : null}
            </div>
            <div style={{ borderTop: "1px solid var(--ds-border)", paddingTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
              <strong>Sending schedule</strong>
              <div className="sv-chips">
                {DAYS.map((day) => <button key={day} type="button" aria-pressed={days.includes(day)} className={`sv-btn is-sm${days.includes(day) ? " is-primary" : ""}`} onClick={() => setDays(days.includes(day) ? days.filter((d) => d !== day) : [...days, day])}>{day}</button>)}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 2fr", gap: 12 }}>
                <Field label="From" htmlFor="wiz-from"><input id="wiz-from" type="time" className="sv-input" value={windowStart} onChange={(event) => setWindowStart(event.target.value)} /></Field>
                <Field label="To" htmlFor="wiz-to"><input id="wiz-to" type="time" className="sv-input" value={windowEnd} onChange={(event) => setWindowEnd(event.target.value)} /></Field>
                <Field label="Time zone" htmlFor="wiz-tz"><select id="wiz-tz" className="sv-select" value={timezone} onChange={(event) => setTimezone(event.target.value)}>{zones.map((zone) => <option key={zone} value={zone}>{zone.replace(/_/g, " ")}</option>)}</select></Field>
              </div>
            </div>
          </>
        ) : null}

        {last && draftReady ? (
          <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Checkbox checked={launch} onChange={setLaunch} label="Launch the campaign automatically" />
            <span>Launch the campaign as soon as it is created</span>
          </label>
        ) : null}

        <div className="sv-wizard-foot">
          {step === 1 ? <Button onClick={() => navigate(svPath("cold-email-campaign-agent"))}>Cancel</Button> : <Button onClick={() => go(step - 1)} disabled={creating}>Previous</Button>}
          {!last ? <Button variant="primary" disabled={!ready[current]} onClick={() => go(step + 1)}>Next</Button> : <Button variant="primary" disabled={!steps.every((key) => ready[key]) || creating} onClick={() => void create()}>{creating ? "Creating…" : launch ? "Create and launch" : "Create campaign"}</Button>}
        </div>
      </Card>
    </div>
  );
}
