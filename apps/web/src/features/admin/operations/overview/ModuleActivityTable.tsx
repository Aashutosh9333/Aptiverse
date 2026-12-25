"use client";
import { Card, Cell, DataTable, Row } from "../components/ops-ui";
import { useOperationsOverview } from "../hooks/useOperationsOverview";
import { fmtChange, fmtNumber } from "../utils/formatOperationalMetrics";

export function ModuleActivityTable() {
  const { modules } = useOperationsOverview();
  return (
    <Card title="Platform Module Activity" desc="Current platform totals (actual counts).">
      <DataTable head={["Module", "Activity Metric", "Current Period", "Change"]}>
        {modules.map((m) => (
          <Row key={m.module}>
            <Cell className="font-semibold">{m.module}</Cell>
            <Cell className="text-muted">{m.metric}</Cell>
            <Cell>{fmtNumber(m.current)}</Cell>
            <Cell className={m.change >= 0 ? "font-semibold text-success-strong" : "font-semibold text-error-strong"}>{fmtChange(m.change)}</Cell>
          </Row>
        ))}
      </DataTable>
    </Card>
  );
}
