"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { Btn, Card, SampleNote } from "../components/ops-ui";
import { useAuditLogs } from "../hooks/useAuditLogs";
import type { AuditEntry } from "../types/audit.types";
import { AuditEventDrawer } from "./AuditEventDrawer";
import { AuditExportDialog } from "./AuditExportDialog";
import { AuditLogFilters } from "./AuditLogFilters";
import { AuditLogTable } from "./AuditLogTable";

/** State P30-R: audit log explorer. Every admin action in this page appends here. */
export function AuditLogExplorer() {
  const { entries, total, query, setQuery, outcome, setOutcome } = useAuditLogs();
  const [selected, setSelected] = useState<AuditEntry | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Audit Logs</h2>
        <p className="mt-1 text-sm text-muted">
          Append-only administrative history ({entries.length} of {total} shown). Actions you take in this console appear here immediately.
        </p>
      </div>
      <SampleNote />
      <Card action={<Btn onClick={() => setExportOpen(true)}><Download size={15} /> Export CSV</Btn>}>
        <div className="mb-4">
          <AuditLogFilters query={query} setQuery={setQuery} outcome={outcome} setOutcome={setOutcome} />
        </div>
        <AuditLogTable entries={entries} onSelect={setSelected} />
      </Card>
      {selected ? <AuditEventDrawer entry={selected} onClose={() => setSelected(null)} /> : null}
      {exportOpen ? <AuditExportDialog entries={entries} onClose={() => setExportOpen(false)} /> : null}
    </div>
  );
}
