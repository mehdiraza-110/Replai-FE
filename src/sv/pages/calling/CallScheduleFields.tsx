import { useMemo } from "react";
import type { CallSettings } from "../../api/calling";
import { Field } from "../../ui";

const WEEK = [["Mon", 1], ["Tue", 2], ["Wed", 3], ["Thu", 4], ["Fri", 5], ["Sat", 6], ["Sun", 0]] as const;
const HOURS = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);

export const defaultCallSettings = (): CallSettings => ({
  agentId: null, days: [1, 2, 3, 4, 5], windowStart: "09:00", windowEnd: "17:00",
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC", maxAttempts: 2,
});

export function CallScheduleFields({ value, onChange }: { value: CallSettings; onChange: (next: CallSettings) => void }) {
  const zones = useMemo(() => { const list = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : ["UTC"]; return list.includes(value.timezone) ? list : [value.timezone, ...list]; }, [value.timezone]);
  const set = (patch: Partial<CallSettings>) => onChange({ ...value, ...patch });
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="sv-chips">
        {WEEK.map(([label, day]) => <button key={day} type="button" aria-pressed={value.days.includes(day)} className={`sv-btn is-sm${value.days.includes(day) ? " is-primary" : ""}`} onClick={() => set({ days: value.days.includes(day) ? value.days.filter((d) => d !== day) : [...value.days, day] })}>{label}</button>)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 2fr", gap: 12 }}>
        <Field label="From" htmlFor="call-from"><select id="call-from" className="sv-select" value={value.windowStart} onChange={(event) => set({ windowStart: event.target.value })}>{HOURS.map((h) => <option key={h}>{h}</option>)}</select></Field>
        <Field label="To" htmlFor="call-to"><select id="call-to" className="sv-select" value={value.windowEnd} onChange={(event) => set({ windowEnd: event.target.value })}>{HOURS.map((h) => <option key={h}>{h}</option>)}</select></Field>
        <Field label="Time zone" htmlFor="call-tz"><select id="call-tz" className="sv-select" value={value.timezone} onChange={(event) => set({ timezone: event.target.value })}>{zones.map((zone) => <option key={zone} value={zone}>{zone.replace(/_/g, " ")}</option>)}</select></Field>
      </div>
      <Field label="Attempts per lead" htmlFor="call-attempts"><select id="call-attempts" className="sv-select" value={value.maxAttempts} onChange={(event) => set({ maxAttempts: Number(event.target.value) })}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></Field>
    </div>
  );
}
