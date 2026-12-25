"use client";
import { Badge, Cell, DataTable, EmptyState, Row, statusTone } from "../components/ops-ui";
import type { AuditEntry } from "../types/audit.types";
import { sanitizeAuditDisplay } from "../utils/sanitizeAuditDisplay";

export function AuditLogTable({ entries, onSelect }: {
  entries: AuditEntry[]; onSelect: (e: AuditEntry) => void;
}) {
  if (entries.length === 0) return <EmptyState title="No audit entries" desc="Nothing matches this filter." />;
  return (
    <DataTable head={["When", "Actor", "Action", "Target", "Outcome"]}>
      {entries.map((raw) => {
        const e = sanitizeAuditDisplay(raw);
        return (
          <Row key={e.id} onClick={() => onSelect(raw)}>
            <Cell className="whitespace-nowrap text-muted">{e.at}</Cell>
            <Cell><span className="font-semibold">{e.actor}</span><br /><span className="text-xs text-muted">{e.actorRole}</span></Cell>
            <Cell><code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-xs text-ink">{e.action}</code></Cell>
            <Cell className="max-w-[260px]">{e.target}</Cell>
            <Cell><Badge tone={statusTone(e.outcome)}>{e.outcome}</Badge></Cell>
          </Row>
        );
      })}
    </DataTable>
  );
}
