"use client";
import { Badge, Select, SettingsCard } from "../components/SettingsCard";
import { SettingsSection } from "../components/SettingsSection";
import { useSecurityActivity } from "../hooks/useSecurityActivity";
import { formatSecurityEvent } from "../utils/formatSecurityEvent";
import type { SecurityEventKind } from "../types/session.types";
const FILTERS: (SecurityEventKind | "all")[] = ["all", "sign-in", "password", "two-factor", "session", "email", "export", "account"];
export function SecurityActivityTimeline() {
  const { events, filter, setFilter } = useSecurityActivity();
  return (
    <SettingsSection title="Security Activity" desc="Recent security events on your account.">
      <SettingsCard action={
        <Select aria-label="Filter events" value={filter} onChange={(e) => setFilter(e.target.value as SecurityEventKind | "all")} className="w-auto">
          {FILTERS.map((f) => <option key={f} value={f}>{f === "all" ? "All events" : f}</option>)}
        </Select>}>
        {events.length === 0 ? <p className="text-sm text-muted">No events of this type yet.</p> : (
          <ol className="relative space-y-4 border-l border-border pl-5">
            {events.map((e) => {
              const meta = formatSecurityEvent(e);
              return (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full bg-primary-filled" aria-hidden />
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">{e.title} <Badge tone={meta.tone === "primary" ? "pill" : meta.tone}>{meta.label}</Badge></p>
                  <p className="text-sm text-muted">{e.detail}</p>
                  <p className="text-xs text-muted">{e.at}</p>
                </li>
              );
            })}
          </ol>
        )}
      </SettingsCard>
    </SettingsSection>
  );
}
