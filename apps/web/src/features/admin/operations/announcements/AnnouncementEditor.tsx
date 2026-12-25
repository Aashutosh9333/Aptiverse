"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, Input, Select, Textarea } from "../components/ops-ui";
import { adminApi, runAdminAction } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { Announcement } from "../types/operations.types";
import { AnnouncementPreview } from "./AnnouncementPreview";

export function AnnouncementEditor({ announcement, onClose }: {
  announcement: Announcement | null; onClose: () => void;
}) {
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const [title, setTitle] = useState(announcement?.title ?? "");
  const [body, setBody] = useState(announcement?.body ?? "");
  const [audience, setAudience] = useState(announcement?.audience ?? "All users");
  const [error, setError] = useState("");

  const save = (status: Announcement["status"]) => {
    if (title.trim().length < 5 || body.trim().length < 15) {
      setError("Title (5+) and body (15+) are required.");
      return;
    }
    const audienceKey = ({ "All users": "all", "All learners": "learners",
      "Verified organizations": "organizations", "Admins only": "admins",
      "Reviewers": "reviewers" } as Record<string, string>)[audience] ?? "all";
    const apply = async (reason: string) => {
      const ok = await runAdminAction(setToast, logAudit, async () => {
        if (announcement) {
          await adminApi.updateAnnouncement(announcement.id, {
            title: title.trim(), body: body.trim(), audience: audienceKey,
            status: status === "Published" ? "published" : "draft",
            version: announcement.version ?? 1, reason,
          });
        } else {
          await adminApi.createAnnouncement({
            title: title.trim(), body: body.trim(), audience: audienceKey,
            publishNow: status === "Published", reason,
          });
        }
      }, `Announcement ${status.toLowerCase()} (audited; delivery deduped).`);
      if (ok) onClose();
    };
    if (status === "Published") {
      requestSensitive({
        title: "Publish announcement?",
        description: `“${title}” will be shown to ${audience}.`,
        actionLabel: "Publish announcement",
        onConfirm: apply,
      });
    } else {
      void apply("Draft saved from operations console.");
    }
  };

  return (
    <DialogShell title={announcement ? `Edit ${announcement.id}` : "New Announcement"} onClose={onClose} wide>
      <div className="space-y-4">
        <Field label="Title" error={error}>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Body">
          <Textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <Field label="Audience">
          <Select value={audience} onChange={(e) => setAudience(e.target.value)}>
            {["All users", "All learners", "Verified organizations", "Reviewers", "Admins only"].map((a) => <option key={a}>{a}</option>)}
          </Select>
        </Field>
        <AnnouncementPreview announcement={{ title, body, audience }} />
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn onClick={() => save("Draft")}>Save draft</Btn>
          <Btn variant="primary" onClick={() => save("Published")}>Publish</Btn>
        </div>
      </div>
    </DialogShell>
  );
}
