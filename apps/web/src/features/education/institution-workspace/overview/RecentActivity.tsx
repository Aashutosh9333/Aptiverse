"use client";
import { Card, EmptyState } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
export function RecentActivity() {
  const activityFeed = useInstitutionStore((s) => s.activityFeed);
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Recent Activity</h2>
      {activityFeed.length === 0 ? <div className="mt-3"><EmptyState title="No recent activity" detail="Institution activity and audit events will appear here." /></div> : (
      <ul className="mt-3 space-y-3.5">
        {activityFeed.map((a) => (
          <li key={a.id} className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary-filled" /><span><span className="block text-sm text-ink">{a.text}</span><span className="block text-xs text-muted">{a.time}</span></span></li>
        ))}
      </ul>)}
    </Card>
  );
}
