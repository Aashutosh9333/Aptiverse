"use client";
import { Card } from "../../shared/components/education-ui";
import { useInstitutionAnalytics } from "../hooks/useInstitutionAnalytics";
export function LearningOutcomesChart() {
  const { outcomes } = useInstitutionAnalytics();
  const total = outcomes.completed + outcomes.inProgress + outcomes.notStarted + outcomes.paused;
  const segments = [
    { label: "Completed", value: outcomes.completed, color: "var(--success)" },
    { label: "In Progress", value: outcomes.inProgress, color: "var(--primary-filled)" },
    { label: "Not Started", value: outcomes.notStarted, color: "var(--border)" },
    { label: "Paused", value: outcomes.paused, color: "var(--accent-purple)" },
  ];
  const R = 62; const C = 2 * Math.PI * R; let offset = 0;
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Learning Outcomes</h2>
      <p className="text-sm text-muted">{total.toLocaleString("en-IN")} learning-path enrollments</p>
      <div className="relative mx-auto mt-4 h-44 w-44">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" role="img" aria-label={`Donut chart: ${total ? Math.round((outcomes.completed / total) * 100) : 0} percent completed`}>
          {segments.map((s) => {
            const len = total ? (s.value / total) * C : 0; const el = (
              <circle key={s.label} cx="80" cy="80" r={R} fill="none" stroke={s.color} strokeWidth="22"
                strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset}><title>{`${s.label}: ${s.value}`}</title></circle>
            ); offset += len; return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="font-display text-3xl font-bold text-ink">{total ? Math.round((outcomes.completed / total) * 100) : 0}%</span><span className="text-xs text-muted">Completed</span></div>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted">
        {segments.map((s) => <li key={s.label} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.label}<strong className="ml-auto text-ink">{s.value}</strong></li>)}
      </ul>
      <p className="mt-3 text-xs text-muted">Enrollment records, not unique student counts.</p>
    </Card>
  );
}
