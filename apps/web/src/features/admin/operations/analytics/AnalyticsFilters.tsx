"use client";
import { Select } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function AnalyticsFilters() {
  const range = useOperationsStore((s) => s.range);
  const setRange = useOperationsStore((s) => s.setRange);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select aria-label="Analytics range" value={range} onChange={(e) => setRange(e.target.value)} className="w-auto">
        {["Last 7 Days", "Last 30 Days", "Last 90 Days"].map((r) => <option key={r}>{r}</option>)}
      </Select>
      <Select aria-label="Segment" className="w-auto" defaultValue="All users">
        {["All users", "Learners", "Reviewers", "Employers"].map((r) => <option key={r}>{r}</option>)}
      </Select>
      <span className="text-xs text-muted">Aggregate analytics only — no individual tracking.</span>
    </div>
  );
}
