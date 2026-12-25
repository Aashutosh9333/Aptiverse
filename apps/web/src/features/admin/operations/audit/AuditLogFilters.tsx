"use client";
import { Input, Select } from "../components/ops-ui";

export function AuditLogFilters({ query, setQuery, outcome, setOutcome }: {
  query: string; setQuery: (v: string) => void;
  outcome: string; setOutcome: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Input aria-label="Search audit logs" placeholder="Search actor, action, target…" value={query}
        onChange={(e) => setQuery(e.target.value)} className="w-auto min-w-[240px]" />
      <Select aria-label="Outcome" value={outcome} onChange={(e) => setOutcome(e.target.value)} className="w-auto">
        {["All", "success", "denied", "failed"].map((s) => <option key={s}>{s}</option>)}
      </Select>
    </div>
  );
}
