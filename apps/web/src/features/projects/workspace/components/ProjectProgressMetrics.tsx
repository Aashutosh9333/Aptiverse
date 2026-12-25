import type { Milestone, ProjectMeta } from "../types/workspace.types";

export interface ProjectProgressMetricsProps {
  milestones: Milestone[];
  project: ProjectMeta;
  checksPassed: number;
  checksTotal: number;
  progressPct: number;
  completedRequired: number;
  totalRequired: number;
}

export function ProjectProgressMetrics({
  milestones, project, checksPassed, checksTotal,
  progressPct, completedRequired, totalRequired,
}: ProjectProgressMetricsProps) {
  const completed = milestones.filter((m) => m.status === "Completed").length;
  const inProgress = milestones.filter((m) => m.status === "In Progress").length;
  const pending = milestones.length - completed - inProgress;
  const metrics = [
    { label: "Overall Progress", value: `${progressPct}%`, sub: `${completedRequired} of ${totalRequired} required tasks completed`, pct: progressPct },
    { label: "Completed Milestones", value: `${completed}/${milestones.length}`, sub: `${inProgress} in progress · ${pending} pending`, pct: milestones.length ? (completed / milestones.length) * 100 : 0 },
    { label: "Estimated Project Time", value: project.estimatedHours, sub: "Recorded time is not tracked yet", pct: progressPct },
    { label: "Required Checks Passed", value: `${checksPassed}/${checksTotal}`, sub: `${checksTotal - checksPassed} checks remaining`, pct: checksTotal ? (checksPassed / checksTotal) * 100 : 0 },
  ];
  return (
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Project progress metrics">
      {metrics.map((m) => (
        <article key={m.label} className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs text-muted">{m.label}</p>
          <p className="mt-1 font-display text-[26px] font-bold leading-none">{m.value}</p>
          <p className="mt-1 text-xs text-muted">{m.sub}</p>
          <div className="mt-2 h-2 rounded-full bg-border"><div className="h-2 rounded-full bg-primary-filled" style={{ width: `${Math.min(100, m.pct)}%` }} /></div>
        </article>
      ))}
    </section>
  );
}
