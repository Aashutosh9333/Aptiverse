"use client";
import { useState } from "react";
import { Btn, Card, SampleNote } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import type { Announcement } from "../types/operations.types";
import { AnnouncementEditor } from "./AnnouncementEditor";
import { AnnouncementTable } from "./AnnouncementTable";

/** State P30-U: announcements. */
export function AnnouncementManagement() {
  const announcements = useOperationsStore((s) => s.announcements);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [creating, setCreating] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Announcements</h2>
          <p className="mt-1 text-sm text-muted">Platform banners and release notes for learners and employers.</p>
        </div>
        <Btn variant="primary" onClick={() => setCreating(true)}>New announcement</Btn>
      </div>
      <SampleNote />
      <Card>
        <AnnouncementTable announcements={announcements} onEdit={setEditing} />
      </Card>
      {creating ? <AnnouncementEditor announcement={null} onClose={() => setCreating(false)} /> : null}
      {editing ? <AnnouncementEditor announcement={editing} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}
