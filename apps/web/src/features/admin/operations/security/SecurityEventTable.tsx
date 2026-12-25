"use client";
import { Badge, Cell, DataTable, EmptyState, Row, statusTone } from "../components/ops-ui";
import type { SecurityEvent } from "../types/audit.types";

export function SecurityEventTable({ events, onSelect }: {
  events: SecurityEvent[]; onSelect: (e: SecurityEvent) => void;
}) {
  if (events.length === 0) return <EmptyState title="No security events" desc="Nothing matches this filter." />;
  return (
    <DataTable head={["Event", "Severity", "Subject", "Source IP", "When", "Status"]}>
      {events.map((e) => (
        <Row key={e.id} onClick={() => onSelect(e)}>
          <Cell><span className="font-semibold">{e.type}</span><br /><span className="text-xs text-muted">{e.id}</span></Cell>
          <Cell><Badge tone={statusTone(e.severity)}>{e.severity}</Badge></Cell>
          <Cell>{e.subject}</Cell>
          <Cell className="text-muted">{e.ip}</Cell>
          <Cell className="text-muted">{e.at}</Cell>
          <Cell><Badge tone={statusTone(e.status)}>{e.status}</Badge></Cell>
        </Row>
      ))}
    </DataTable>
  );
}
