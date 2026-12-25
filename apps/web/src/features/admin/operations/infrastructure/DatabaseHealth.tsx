"use client";
import { Card } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function DatabaseHealth() {
  const services = useOperationsStore((s) => s.services);
  const db = services.find((s) => s.id === "database" || /postgres|database/i.test(s.name));
  return (
    <Card title="PostgreSQL Database" desc="Live probe result at page load.">
      {db ? (
        <div className="space-y-2 text-sm">
          <p className="flex justify-between"><span className="text-muted">Status</span><strong className="text-ink">{db.status}</strong></p>
          <p className="flex justify-between"><span className="text-muted">{db.detailLabel || "Detail"}</span><strong className="text-ink">{db.detail || "—"}</strong></p>
          <p className="flex justify-between"><span className="text-muted">Latency</span><strong className="text-ink">{db.latencyMs === null ? "—" : `${db.latencyMs} ms`}</strong></p>
          <p className="flex justify-between"><span className="text-muted">Checked</span><strong className="text-ink">{db.checkedAt || "—"}</strong></p>
        </div>
      ) : <p className="text-sm text-muted">Database probe not available for your role.</p>}
      <p className="mt-3 text-xs text-muted">Backups are an operator responsibility; no backup status is claimed here.</p>
    </Card>
  );
}
