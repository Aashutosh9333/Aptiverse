"use client";
import { Plus } from "lucide-react";
import { Btn, Card, StatusBadge } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useInstitutionStore } from "../store/institution-ui.store";
export function AnnouncementList() {
  const announcements = useInstitutionStore((s) => s.announcements);
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Announcements" subtitle="Academic announcements with audience targeting and scheduling.">
        <Btn variant="primary" onClick={() => openDrawer("announcement-editor")}><Plus className="h-4 w-4" />Create Announcement</Btn>
      </InstitutionPageHeader>
      <div className="grid gap-4 md:grid-cols-2">
        {announcements.map((a) => (
          <Card key={a.id}>
            <div className="flex items-start justify-between gap-2"><h3 className="font-display font-bold text-ink">{a.title}</h3><StatusBadge status={a.status} /></div>
            <p className="mt-2 text-sm text-muted">{a.body}</p>
            <p className="mt-3 text-xs text-muted">{a.dateLabel} · {a.audience}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
