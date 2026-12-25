"use client";
import { Megaphone } from "lucide-react";
import type { Announcement } from "../types/operations.types";

export function AnnouncementPreview({ announcement }: { announcement: Pick<Announcement, "title" | "body" | "audience"> }) {
  return (
    <div className="rounded-2xl border border-accent-purple/40 bg-pill px-4 py-3" role="note" aria-label="Announcement preview">
      <p className="flex items-center gap-2 font-display font-bold text-ink">
        <Megaphone size={16} className="text-accent-purple" /> {announcement.title || "Announcement title"}
      </p>
      <p className="mt-1 text-sm text-ink">{announcement.body || "Announcement body preview…"}</p>
      <p className="mt-2 text-xs text-muted">Audience: {announcement.audience}</p>
    </div>
  );
}
