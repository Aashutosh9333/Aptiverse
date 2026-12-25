"use client";
import { Card, StatusBadge } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
export function AnnouncementPreview() {
  const announcements = useInstitutionStore((s) => s.announcements);
  const setView = useInstitutionStore((s) => s.setView);
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-ink">Announcements</h2>
        <span className="flex gap-3 text-sm"><button onClick={() => setView("announcements")} className="font-medium text-primary hover:underline">View All</button>
        <button onClick={() => openDrawer("announcement-editor")} className="font-medium text-primary hover:underline">Create Announcement</button></span>
      </div>
      <ul className="mt-3 space-y-3">
        {announcements.filter((a) => a.status !== "Draft").slice(0, 2).map((a) => (
          <li key={a.id} className="rounded-xl bg-surface-subtle p-3.5">
            <div className="flex items-start justify-between gap-2"><p className="text-sm font-semibold text-ink">{a.title}</p><StatusBadge status={a.status} /></div>
            <p className="mt-1 text-xs text-muted">{a.dateLabel} · {a.audience}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
