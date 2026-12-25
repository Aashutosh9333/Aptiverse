import type { ActivityItem } from "../types/workspace.types";

export interface ProjectActivityTimelineProps {
  activity: ActivityItem[];
}

export function ProjectActivityTimeline({ activity }: ProjectActivityTimelineProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">Recent Activity</h2>
      </div>
      {activity.length === 0 ? <p className="mt-3 text-sm text-muted">No activity yet — enroll and complete tasks to build your timeline.</p> : null}
      <ul className="mt-3 divide-y divide-border">{activity.map((a) => (
        <li key={a.id} className="flex justify-between gap-3 py-3 text-sm"><span>• {a.t}</span><span className="shrink-0 text-muted">{a.when}</span></li>
      ))}</ul>
    </article>
  );
}
