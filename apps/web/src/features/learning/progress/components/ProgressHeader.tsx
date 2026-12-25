"use client";
import { Download, Target } from "lucide-react";
interface Props { range: string; onRange: (r: string) => void; onExport: () => void; onSetGoal: () => void; liveLine: string }
export function ProgressHeader({ range, onRange, onExport, onSetGoal, liveLine }: Props) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-display text-[28px] font-bold leading-tight">Learning Progress</h1>
        <p className="mt-1 text-sm text-muted">Track your learning journey, build consistency and turn knowledge into practical skills.</p>
        <p className="mt-1 text-xs text-muted">{liveLine}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <select value={range} onChange={(e) => onRange(e.target.value)} aria-label="Date range" className="rounded-[10px] border border-border bg-surface px-3 py-2.5 text-sm font-medium">
          {["Last 7 Days", "Last 30 Days", "Last 90 Days", "Last 12 Months"].map((r) => <option key={r}>{r}</option>)}
        </select>
        <button onClick={onExport} className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold"><Download size={16} /> Export Report</button>
        <button onClick={onSetGoal} className="flex items-center gap-2 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white"><Target size={16} /> Set Learning Goal</button>
      </div>
    </div>
  );
}
