"use client";
import { Badge, Btn, Card, Cell, DataTable, Row, statusTone } from "../components/ops-ui";
import { runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";

export function JobListingTable() {
  const listings = useOperationsStore((s) => s.listings);
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const change = (id: string, title: string, status: "Published" | "Paused" | "Closed") =>
    requestSensitive({
      title: `${status === "Closed" ? "Close" : status} listing?`,
      description: `“${title}” becomes ${status}. Applicants are notified; applications are preserved.`,
      actionLabel: status === "Closed" ? "Close listing" : `Set ${status}`,
      danger: status === "Closed",
      onConfirm: (reason) => runAdminAction(setToast, logAudit, async () => {
        // Pause/close a listing = content removal (MFA), applications preserved.
        const { api } = await import("@/lib/api");
        await api("/api/v1/admin/content/removal", {
          method: "POST",
          body: JSON.stringify(sensitiveBody({ targetType: "job", targetId: id, reason })),
        });
      }, `Listing ${status.toLowerCase()} via moderation removal (audited, reversible).`),
    });
  return (
    <Card title="Job Listings" desc="Flagged listings need moderation review. Removal preserves applications.">
      <DataTable head={["Job", "Company", "Status", "Applications", "Reports", "Posted", "Actions"]}>
        {listings.map((l) => (
          <Row key={l.id}>
            <Cell><span className="font-semibold">{l.title}</span><br /><span className="text-xs text-muted">{l.id}</span></Cell>
            <Cell>{l.company}</Cell>
            <Cell><Badge tone={statusTone(l.status)}>{l.status}</Badge></Cell>
            <Cell>{l.applications}</Cell>
            <Cell>{l.reports > 0 ? <Badge tone="error">{l.reports}</Badge> : "0"}</Cell>
            <Cell className="text-muted">{l.posted}</Cell>
            <Cell>
              <span className="flex gap-1.5">
                {l.status !== "Closed" ? <Btn className="!px-2.5 !py-1 text-xs" variant="danger" onClick={() => change(l.id, l.title, "Closed")}>Close</Btn> : null}
                {l.status === "Flagged" ? <Btn className="!px-2.5 !py-1 text-xs" onClick={() => change(l.id, l.title, "Paused")}>Pause</Btn> : null}
              </span>
            </Cell>
          </Row>
        ))}
      </DataTable>
    </Card>
  );
}
