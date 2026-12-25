"use client";
import { input } from "../components/interview-ui";

export interface HistoryFilter { query: string; type: string; ratedOnly: boolean }
export function SessionHistoryFilters({ filter, onChange }: { filter: HistoryFilter; onChange: (f: HistoryFilter) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input aria-label="Search sessions" className={`${input} max-w-56`} placeholder="Search sessions…" value={filter.query} onChange={(e) => onChange({ ...filter, query: e.target.value })} />
      <select aria-label="Interview type" className={`${input} w-auto`} value={filter.type} onChange={(e) => onChange({ ...filter, type: e.target.value })}>
        <option value="all">All types</option><option value="technical">Technical</option><option value="coding">Coding</option>
        <option value="system-design">System Design</option><option value="behavioral">Behavioral</option><option value="full-mock">Full Mock</option>
      </select>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={filter.ratedOnly} onChange={(e) => onChange({ ...filter, ratedOnly: e.target.checked })} className="h-4 w-4 accent-[var(--primary-filled)]" />Rated only
      </label>
    </div>
  );
}
