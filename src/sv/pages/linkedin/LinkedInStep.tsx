import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { linkedInApi, type LinkedInSettings, type SearchOption } from "../../api/linkedin";
import { Button, Field } from "../../ui";
import { DAYS, errorText } from "../cold-email/shared";

export const defaultLinkedInSettings = (): LinkedInSettings => ({
  note: "", messages: [{ body: "", delayDays: 0 }], days: ["Mon", "Tue", "Wed", "Thu", "Fri"], windowStart: "09:00", windowEnd: "17:00",
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  search: { keywords: "", title: "", locations: [], industries: [], maxLeads: 100 },
});

export const hasSearch = (s: LinkedInSettings) => Boolean(s.search.keywords.trim() || s.search.title.trim() || s.search.locations.length || s.search.industries.length);

/** Type a place or industry and pick from LinkedIn's own list. */
function OptionPicker({ id, type, label, value, onChange }: { id: string; type: "LOCATION" | "INDUSTRY"; label: string; value: SearchOption[]; onChange: (next: SearchOption[]) => void }) {
  const [text, setText] = useState("");
  const [options, setOptions] = useState<SearchOption[]>([]);
  useEffect(() => {
    if (text.trim().length < 2) { setOptions([]); return undefined; }
    let cancelled = false;
    const timer = window.setTimeout(() => linkedInApi.searchOptions(type, text).then((list) => !cancelled && setOptions(list)).catch(() => undefined), 400);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [type, text]);
  return (
    <Field label={label} htmlFor={id}>
      <input id={id} className="sv-input" value={text} placeholder="Start typing…" autoComplete="off" onChange={(event) => setText(event.target.value)} />
      {options.length ? (
        <div className="sv-chips" style={{ marginTop: 6 }}>
          {options.filter((o) => !value.some((v) => v.id === o.id)).map((o) => <button key={o.id} type="button" className="sv-btn is-sm" onClick={() => { onChange([...value, o]); setText(""); }}><Plus className="sv-icon" aria-hidden /> {o.name}</button>)}
        </div>
      ) : null}
      {value.length ? (
        <div className="sv-chips" style={{ marginTop: 6 }}>
          {value.map((v) => <button key={v.id} type="button" className="sv-btn is-sm is-primary" aria-label={`Remove ${v.name}`} onClick={() => onChange(value.filter((x) => x.id !== v.id))}>{v.name} <X className="sv-icon" aria-hidden /></button>)}
        </div>
      ) : null}
    </Field>
  );
}

export function LinkedInStep({ value, onChange, mustSearch }: { value: LinkedInSettings; onChange: (next: LinkedInSettings) => void; mustSearch: boolean }) {
  const set = (patch: Partial<LinkedInSettings>) => onChange({ ...value, ...patch });
  const search = (patch: Partial<LinkedInSettings["search"]>) => set({ search: { ...value.search, ...patch } });
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof linkedInApi.preview>> | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const zones = useMemo(() => { const list = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : ["UTC"]; return list.includes(value.timezone) ? list : [value.timezone, ...list]; }, [value.timezone]);

  async function runPreview() {
    setBusy(true);
    setError("");
    try {
      setPreview(await linkedInApi.preview(value.search));
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <strong>Find people <span className="sv-hint">{mustSearch ? "· who should this campaign reach?" : "· optional, in addition to your leads with a LinkedIn link"}</span></strong>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="Job title" htmlFor="li-title"><input id="li-title" className="sv-input" placeholder="e.g. Operations manager" value={value.search.title} onChange={(event) => search({ title: event.target.value })} /></Field>
        <Field label="Keywords" htmlFor="li-keywords"><input id="li-keywords" className="sv-input" placeholder="e.g. restaurant" value={value.search.keywords} onChange={(event) => search({ keywords: event.target.value })} /></Field>
        <OptionPicker id="li-location" type="LOCATION" label="Locations" value={value.search.locations} onChange={(locations) => search({ locations })} />
        <OptionPicker id="li-industry" type="INDUSTRY" label="Industries" value={value.search.industries} onChange={(industries) => search({ industries })} />
      </div>
      <Field label="Stop after finding" htmlFor="li-max"><select id="li-max" className="sv-select" value={value.search.maxLeads} onChange={(event) => search({ maxLeads: Number(event.target.value) })}>{[25, 50, 100, 250, 500, 1000].map((n) => <option key={n} value={n}>{n} people</option>)}</select></Field>
      <div><Button size="sm" disabled={!hasSearch(value) || busy} onClick={() => void runPreview()}>{busy ? "Searching…" : "Preview matches"}</Button></div>
      {error ? <p className="sv-banner is-error" role="alert" style={{ margin: 0 }}>{error}</p> : null}
      {preview ? (
        <div>
          <p className="sv-hint" style={{ margin: "0 0 4px" }}>{preview.total === null ? "First matches:" : `About ${preview.total.toLocaleString()} matches. First few:`}</p>
          {preview.people.map((p) => <div key={p.providerUserId} style={{ padding: "6px 0", borderTop: "1px solid var(--ds-border)" }}><div style={{ fontWeight: 500 }}>{p.fullName}</div><div className="sv-hint">{[p.headline, p.location].filter(Boolean).join(" · ")}</div></div>)}
          {preview.people.length === 0 ? <p className="sv-hint">Nobody matched. Try fewer filters.</p> : null}
        </div>
      ) : null}

      <strong style={{ borderTop: "1px solid var(--ds-border)", paddingTop: 12 }}>What to send</strong>
      <Field label="Note with the connection request (optional)" htmlFor="li-note">
        <textarea id="li-note" className="sv-input" rows={3} style={{ height: "auto", padding: 10 }} maxLength={280} placeholder="Hi {{firstName}}, I'd like to connect." value={value.note} onChange={(event) => set({ note: event.target.value })} />
      </Field>
      {value.messages.map((message, index) => (
        <div key={index} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <label className="sv-field-label" htmlFor={`li-msg-${index}`}>Message {index + 1} <span className="sv-hint">· {index === 0 ? "after they accept" : "if no reply"}</span></label>
            <span className="sv-actions">
              <label className="sv-hint" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>Wait<input type="number" min={index === 0 ? 0 : 1} max={60} className="sv-input" style={{ width: 64, height: 30 }} aria-label={`Days before message ${index + 1}`} value={message.delayDays} onChange={(event) => set({ messages: value.messages.map((m, i) => (i === index ? { ...m, delayDays: Math.max(0, Number(event.target.value) || 0) } : m)) })} />days</label>
              <button type="button" className="sv-icon-btn" aria-label={`Remove message ${index + 1}`} onClick={() => set({ messages: value.messages.filter((_, i) => i !== index) })}><Trash2 className="sv-icon" aria-hidden /></button>
            </span>
          </div>
          <textarea id={`li-msg-${index}`} className="sv-input" rows={4} style={{ height: "auto", padding: 10 }} maxLength={2000} value={message.body} onChange={(event) => set({ messages: value.messages.map((m, i) => (i === index ? { ...m, body: event.target.value } : m)) })} />
        </div>
      ))}
      {value.messages.length < 5 ? <div><Button size="sm" icon={Plus} onClick={() => set({ messages: [...value.messages, { body: "", delayDays: 3 }] })}>Add message</Button></div> : null}
      <p className="sv-hint" style={{ margin: 0 }}>You can use {"{{firstName}}"}, {"{{fullName}}"} and {"{{company}}"}. Nothing more is sent to someone who replies.</p>

      <strong style={{ borderTop: "1px solid var(--ds-border)", paddingTop: 12 }}>When</strong>
      <div className="sv-chips">
        {DAYS.map((day) => <button key={day} type="button" aria-pressed={value.days.includes(day)} className={`sv-btn is-sm${value.days.includes(day) ? " is-primary" : ""}`} onClick={() => set({ days: value.days.includes(day) ? value.days.filter((d) => d !== day) : [...value.days, day] })}>{day}</button>)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 2fr", gap: 12 }}>
        <Field label="From" htmlFor="li-from"><input id="li-from" type="time" className="sv-input" value={value.windowStart} onChange={(event) => set({ windowStart: event.target.value })} /></Field>
        <Field label="To" htmlFor="li-to"><input id="li-to" type="time" className="sv-input" value={value.windowEnd} onChange={(event) => set({ windowEnd: event.target.value })} /></Field>
        <Field label="Time zone" htmlFor="li-tz"><select id="li-tz" className="sv-select" value={value.timezone} onChange={(event) => set({ timezone: event.target.value })}>{zones.map((zone) => <option key={zone} value={zone}>{zone.replace(/_/g, " ")}</option>)}</select></Field>
      </div>
    </div>
  );
}
