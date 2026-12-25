"use client";
import { Badge, Btn, Cell, DataTable, Row, statusTone } from "../components/ops-ui";
import { adminApi, runAdminAction } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { Announcement } from "../types/operations.types";

export function AnnouncementTable({ announcements, onEdit }: {
  announcements: Announcement[]; onEdit: (a: Announcement) => void;
}) {
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  return (
    <DataTable head={["Announcement", "Audience", "Status", "Published", "Author", "Actions"]}>
      {announcements.map((a) => (
        <Row key={a.id}>
          <Cell><span className="font-semibold">{a.title}</span><br /><span className="text-xs text-muted">{a.id}</span></Cell>
          <Cell>{a.audience}</Cell>
          <Cell><Badge tone={statusTone(a.status)}>{a.status}</Badge></Cell>
          <Cell className="text-muted">{a.publishedAt}</Cell>
          <Cell>{a.author}</Cell>
          <Cell>
            <span className="flex gap-1.5">
              <Btn className="!px-2.5 !py-1 text-xs" onClick={() => onEdit(a)}>Edit</Btn>
              {a.status === "Published" ? (
                <Btn className="!px-2.5 !py-1 text-xs" variant="danger" onClick={() => requestSensitive({
                  title: `Unpublish “${a.title}”?`,
                  description: "The banner disappears for all users immediately.",
                  actionLabel: "Unpublish", danger: true,
                  onConfirm: (reason) => runAdminAction(setToast, logAudit,
                    () => adminApi.updateAnnouncement(a.id, { status: "archived", version: a.version ?? 1, reason }),
                    "Announcement archived (audited)."),
                })}>Unpublish</Btn>
              ) : null}
            </span>
          </Cell>
        </Row>
      ))}
    </DataTable>
  );
}
