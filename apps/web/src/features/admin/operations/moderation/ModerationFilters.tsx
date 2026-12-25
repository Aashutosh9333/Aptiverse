"use client";
import { Input, Select } from "../components/ops-ui";

export function ModerationFilters({ query, setQuery, priority, setPriority, status, setStatus }: {
  query: string; setQuery: (v: string) => void;
  priority: string; setPriority: (v: string) => void;
  status: string; setStatus: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Input aria-label="Search cases" placeholder="Search case ID, title, category…" value={query}
        onChange={(e) => setQuery(e.target.value)} className="w-auto min-w-[220px]" />
      <Select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)} className="w-auto">
        {["All", "High", "Medium", "Low"].map((s) => <option key={s}>{s}</option>)}
      </Select>
      <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto">
        {["All", "Awaiting review", "In investigation", "Action taken", "Closed"].map((s) => <option key={s}>{s}</option>)}
      </Select>
    </div>
  );
}
