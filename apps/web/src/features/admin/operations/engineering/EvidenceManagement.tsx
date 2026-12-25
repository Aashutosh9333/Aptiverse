"use client";
import { Badge, Btn, Card, Cell, DataTable, Row, statusTone } from "../components/ops-ui";
import { runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";

export function EvidenceManagement() {
  const evidence = useOperationsStore((s) => s.evidence);
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  return (
    <Card title="Evidence Management" desc="Review-backed records; revocation is auditable and appealable.">
      <DataTable head={["Evidence", "Title", "Owner", "Status", "Issued", "Action"]}>
        {evidence.map((e) => (
          <Row key={e.id}>
            <Cell className="font-semibold">{e.id}</Cell>
            <Cell>{e.title}</Cell>
            <Cell>{e.owner}</Cell>
            <Cell><Badge tone={statusTone(e.status)}>{e.status}</Badge></Cell>
            <Cell className="text-muted">{e.issued}</Cell>
            <Cell>
              {e.status === "Valid" ? (
                <Btn className="!px-2.5 !py-1 text-xs" variant="danger" onClick={() => requestSensitive({
                  title: `Revoke ${e.id}?`,
                  description: "Public links stop validating immediately. The owner can appeal.",
                  actionLabel: "Revoke evidence", danger: true, requireRecentAuth: true,
                  onConfirm: (reason) => runAdminAction(setToast, logAudit, async () => {
                    const { api } = await import("@/lib/api");
                    await api(`/api/v1/admin/evidence/${e.id}/revoke`, {
                      method: "POST", body: JSON.stringify(sensitiveBody({ reason })),
                    });
                  }, `Evidence revoked (audited; owner notified).`),
                })}>Revoke</Btn>
              ) : <span className="text-xs text-muted">—</span>}
            </Cell>
          </Row>
        ))}
      </DataTable>
    </Card>
  );
}
