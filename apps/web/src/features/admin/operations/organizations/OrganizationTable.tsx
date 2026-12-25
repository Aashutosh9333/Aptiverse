"use client";
import { Badge, Cell, DataTable, Row, statusTone } from "../components/ops-ui";
import type { Organization } from "../types/operations.types";

export function OrganizationTable({ organizations, onSelect }: {
  organizations: Organization[]; onSelect: (o: Organization) => void;
}) {
  return (
    <DataTable head={["Organization", "Type", "Members", "Jobs", "Status", "Risk"]}>
      {organizations.map((o) => (
        <Row key={o.id} onClick={() => onSelect(o)}>
          <Cell><span className="font-semibold">{o.name}</span><br /><span className="text-xs text-muted">{o.id} · {o.owner}</span></Cell>
          <Cell>{o.type}</Cell>
          <Cell>{o.members}</Cell>
          <Cell>{o.jobs}</Cell>
          <Cell><Badge tone={statusTone(o.status)}>{o.status}</Badge></Cell>
          <Cell><Badge tone={o.risk === "High" ? "error" : o.risk === "Medium" ? "warning" : "success"}>{o.risk}</Badge></Cell>
        </Row>
      ))}
    </DataTable>
  );
}
