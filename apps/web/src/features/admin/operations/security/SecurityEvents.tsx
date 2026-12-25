"use client";
import { useMemo, useState } from "react";
import { Card, SampleNote, Select } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import type { SecurityEvent } from "../types/audit.types";
import { SecurityEventDetails } from "./SecurityEventDetails";
import { SecurityEventTable } from "./SecurityEventTable";

/** State P30-P: security events. */
export function SecurityEvents() {
  const events = useOperationsStore((s) => s.securityEvents);
  const [severity, setSeverity] = useState("All");
  const [selected, setSelected] = useState<SecurityEvent | null>(null);
  const filtered = useMemo(() => events.filter((e) => severity === "All" || e.severity === severity), [events, severity]);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Security Events</h2>
        <p className="mt-1 text-sm text-muted">Authentication and abuse signals. Human review before enforcement.</p>
      </div>
      <SampleNote />
      <Card>
        <div className="mb-4">
          <Select aria-label="Severity" value={severity} onChange={(e) => setSeverity(e.target.value)} className="w-auto">
            {["All", "critical", "high", "medium", "low"].map((s) => <option key={s}>{s}</option>)}
          </Select>
        </div>
        <SecurityEventTable events={filtered} onSelect={setSelected} />
      </Card>
      {selected ? <SecurityEventDetails event={selected} onClose={() => setSelected(null)} /> : null}
    </div>
  );
}
