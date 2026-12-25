"use client";
import { Badge, Btn, Card, Cell, DataTable, Row, statusTone } from "../components/ops-ui";
import { adminApi, runAdminAction } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";

export function EmployerTable() {
  const employers = useOperationsStore((s) => s.employers);
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  return (
    <Card title="Employers" desc="Verified employers only may publish jobs.">
      <DataTable head={["Employer", "Jobs", "Applications", "Hires", "Status", "Action"]}>
        {employers.map((e) => (
          <Row key={e.id}>
            <Cell><span className="font-semibold">{e.name}</span><br /><span className="text-xs text-muted">{e.id}</span></Cell>
            <Cell>{e.jobs}</Cell><Cell>{e.applications}</Cell><Cell>{e.hires}</Cell>
            <Cell><Badge tone={statusTone(e.status)}>{e.status}</Badge></Cell>
            <Cell>
              {e.status === "Pending" ? (
                <Btn className="!px-2.5 !py-1 text-xs" variant="soft" onClick={() => requestSensitive({
                  title: `Verify ${e.name}?`,
                  description: "Verification unlocks job publishing. Check documents and listing history first.",
                  actionLabel: "Verify employer",
                  onConfirm: (reason) => runAdminAction(setToast, logAudit,
                    () => adminApi.verifyOrganization(e.id, "verified", reason),
                    `${e.name} verified (audited).`),
                })}>Verify</Btn>
              ) : <span className="text-xs text-muted">—</span>}
            </Cell>
          </Row>
        ))}
      </DataTable>
    </Card>
  );
}
