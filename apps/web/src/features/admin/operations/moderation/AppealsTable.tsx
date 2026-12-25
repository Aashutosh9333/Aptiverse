"use client";
import { Badge, Btn, Card, Cell, DataTable, Row, statusTone } from "../components/ops-ui";
import { adminApi, runAdminAction } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";

/** State P30-K: Reports & Appeals. */
export function AppealsTable() {
  const appeals = useOperationsStore((s) => s.appeals);
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const decide = (id: string, status: "Upheld" | "Overturned") =>
    requestSensitive({
      title: `${status === "Upheld" ? "Uphold original decision" : "Overturn decision"} (${id})?`,
      description: "The appellant is notified with the outcome and reasoning. Appeal decisions are audited.",
      actionLabel: status === "Upheld" ? "Uphold" : "Overturn",
      onConfirm: (reason) => runAdminAction(setToast, logAudit,
        () => adminApi.decideAppeal(id, {
          outcome: status === "Upheld" ? "upheld" : "reversed", reason,
        }),
        `Appeal ${status.toLowerCase()} (audited; independent reviewer enforced).`),
    });
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Reports & Appeals</h2>
        <p className="mt-1 text-sm text-muted">Every enforcement action can be appealed; a different reviewer decides.</p>
      </div>
      <Card>
        <DataTable head={["Appeal", "Case", "Appellant", "Reason", "Submitted", "Status", "Actions"]}>
          {appeals.map((a) => (
            <Row key={a.id}>
              <Cell className="font-semibold">{a.id}</Cell>
              <Cell>{a.caseId}</Cell>
              <Cell>{a.appellant}</Cell>
              <Cell className="max-w-[280px] text-muted">{a.reason}</Cell>
              <Cell className="text-muted">{a.submitted}</Cell>
              <Cell><Badge tone={statusTone(a.status)}>{a.status}</Badge></Cell>
              <Cell>
                {a.status === "Pending" ? (
                  <span className="flex gap-1.5">
                    <Btn className="!px-2.5 !py-1 text-xs" onClick={() => decide(a.id, "Upheld")}>Uphold</Btn>
                    <Btn className="!px-2.5 !py-1 text-xs" variant="soft" onClick={() => decide(a.id, "Overturned")}>Overturn</Btn>
                  </span>
                ) : <span className="text-xs text-muted">—</span>}
              </Cell>
            </Row>
          ))}
        </DataTable>
      </Card>
    </div>
  );
}
