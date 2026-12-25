"use client";
import { TIMELINE_KINDS } from "../utils/formatCaseTimeline";
export function TimelineFilters({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {TIMELINE_KINDS.map((k) => (
        <button key={k} onClick={() => onChange(k)}
          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${value === k ? "bg-primary-filled text-white" : "bg-surface-subtle text-muted hover:text-ink"}`}>
          {k}
        </button>
      ))}
    </div>
  );
}
