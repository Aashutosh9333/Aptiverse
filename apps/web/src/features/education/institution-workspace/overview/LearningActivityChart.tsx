"use client";
import { Card, EmptyState } from "../../shared/components/education-ui";
import { useInstitutionAnalytics } from "../hooks/useInstitutionAnalytics";
import { useAcademicFilters } from "../hooks/useAcademicFilters";
const RANGES = [{ id: "7d", label: "Last 7 Days" }, { id: "30d", label: "Last 30 Days" }, { id: "semester", label: "This Semester" }];
export function LearningActivityChart() {
  const { activity } = useInstitutionAnalytics();
  const { activityRange, setActivityRange } = useAcademicFilters();
  const max = Math.max(100, ...activity.map((d) => Math.max(d.learners, d.contributors))); const W = 560; const H = 200; const pad = 34;
  const x = (i: number) => pad + (i * (W - pad * 2)) / Math.max(1, activity.length - 1);
  const y = (v: number) => H - 24 - (v / max) * (H - 48);
  const line = (key: "learners" | "contributors") => activity.map((d, i) => `${x(i)},${y(d[key])}`).join(" ");
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="font-display text-lg font-bold text-ink">Institution Learning Activity</h2><p className="text-sm text-muted">Weekly learning and engineering participation.</p></div>
        <div className="flex rounded-[10px] border border-border p-1" role="tablist" aria-label="Activity range">
          {RANGES.map((r) => (
            <button key={r.id} role="tab" aria-selected={activityRange === r.id} onClick={() => setActivityRange(r.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${activityRange === r.id ? "bg-pill text-primary-strong" : "text-muted hover:text-ink"}`}>{r.label}</button>
          ))}
        </div>
      </div>
      {activity.length === 0 ? <div className="mt-4"><EmptyState title="No activity data yet" detail="Learning activity appears once cohort analytics are available." /></div> : (<>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full" role="img" aria-label="Line chart of active learners and project contributors">
        {[0.25, 0.5, 0.75, 1].map((f) => { const v = Math.round(max * f); return (
          <g key={v}><line x1={pad} x2={W - pad} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth="1" /><text x={4} y={y(v) + 4} fontSize="11" fill="var(--muted)">{v >= 1000 ? "1,000" : v}</text></g>
        ); })}
        <polyline points={line("learners")} fill="none" stroke="var(--primary-filled)" strokeWidth="2.5" />
        <polyline points={line("contributors")} fill="none" stroke="var(--accent-purple)" strokeWidth="2.5" />
        {activity.map((d, i) => (
          <g key={d.label}>
            <circle cx={x(i)} cy={y(d.learners)} r="4" fill="var(--surface)" stroke="var(--primary-filled)" strokeWidth="2"><title>{`${d.label}: ${d.learners} active learners`}</title></circle>
            <circle cx={x(i)} cy={y(d.contributors)} r="4" fill="var(--surface)" stroke="var(--accent-purple)" strokeWidth="2"><title>{`${d.label}: ${d.contributors} project contributors`}</title></circle>
            <text x={x(i)} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--muted)">{d.label}</text>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex gap-5 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-primary-filled" />Active Learners</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-accent-purple" />Project Contributors</span>
      </div></>)}
    </Card>
  );
}
