"use client";
import Link from "next/link";
import { Badge, Btn, Cell, DataTable, EmptyState, Row, statusTone } from "../components/ops-ui";
import type { ModerationCase } from "../types/operations.types";

export function ModerationTable({ cases, onAssign }: {
  cases: ModerationCase[]; onAssign: (c: ModerationCase) => void;
}) {
  if (cases.length === 0) return <EmptyState title="Queue clear" desc="No cases match these filters. Nice work." />;
  return (
    <DataTable head={["Case", "Category", "Priority", "Status", "Assignee", "Reported", "Reports", "Actions"]}>
      {cases.map((c) => (
        <Row key={c.id}>
          <Cell><span className="font-semibold">{c.id}</span><br /><span className="text-xs text-muted">{c.title}</span></Cell>
          <Cell>{c.category}</Cell>
          <Cell><Badge tone={statusTone(c.priority)}>{c.priority}</Badge></Cell>
          <Cell><Badge tone={statusTone(c.status)}>{c.status}</Badge></Cell>
          <Cell>{c.assignee}</Cell>
          <Cell className="text-muted">{c.reportedAt}</Cell>
          <Cell>{c.reports}</Cell>
          <Cell>
            <span className="flex gap-1.5">
              <Link href={`/admin/reports/${c.id}`}
                className="inline-flex items-center rounded-[10px] bg-pill px-2.5 py-1 text-xs font-semibold text-primary-strong hover:opacity-90">
                Investigate
              </Link>
              {c.assignee === "Unassigned"
                ? <Btn className="!px-2.5 !py-1 text-xs" onClick={() => onAssign(c)}>Assign</Btn>
                : null}
            </span>
          </Cell>
        </Row>
      ))}
    </DataTable>
  );
}
