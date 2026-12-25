"use client";
import { Badge, Cell, DataTable, Row, statusTone } from "../components/ops-ui";
import type { ContentItem } from "../types/operations.types";
import { ContentVisibilityActions } from "./ContentVisibilityActions";

export function ContentTable({ items }: { items: ContentItem[] }) {
  return (
    <DataTable head={["Content", "Kind", "Author", "Status", "Learners", "Reports", "Actions"]}>
      {items.map((c) => (
        <Row key={c.id}>
          <Cell><span className="font-semibold">{c.title}</span><br /><span className="text-xs text-muted">{c.id} · updated {c.updated}</span></Cell>
          <Cell>{c.kind}</Cell>
          <Cell>{c.author}</Cell>
          <Cell><Badge tone={statusTone(c.status)}>{c.status}</Badge></Cell>
          <Cell>{c.learners.toLocaleString("en-IN")}</Cell>
          <Cell>{c.reports > 0 ? <Badge tone="warning">{c.reports}</Badge> : "0"}</Cell>
          <Cell><ContentVisibilityActions item={c} /></Cell>
        </Row>
      ))}
    </DataTable>
  );
}
