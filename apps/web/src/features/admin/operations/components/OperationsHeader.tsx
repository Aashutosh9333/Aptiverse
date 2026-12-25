"use client";
import { Download, RefreshCw } from "lucide-react";
import { useOperationsOverview } from "../hooks/useOperationsOverview";
import { useOperationsStore } from "../store/operations-ui.store";
import { HEALTH_LABEL } from "../utils/calculateServiceStatus";
import { Badge, Btn, Select } from "./ops-ui";
import { QuickAdminActions } from "./QuickAdminActions";

export function OperationsHeader() {
  const range = useOperationsStore((s) => s.range);
  const setRange = useOperationsStore((s) => s.setRange);
  const refresh = useOperationsStore((s) => s.refresh);
  const lastUpdated = useOperationsStore((s) => s.lastUpdated);
  const setExportOpen = useOperationsStore((s) => s.setExportOpen);
  const { overallHealth } = useOperationsOverview();
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-xl">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-bold text-ink">Operations Console</h1>
          <Badge tone={overallHealth === "operational" ? "success" : "warning"}>
            <span className="h-2 w-2 rounded-full bg-success" /> {HEALTH_LABEL[overallHealth]}
          </Badge>
          <Badge tone="success">Live data</Badge>
        </div>
        <p className="mt-1.5 text-sm text-muted">
          Monitor platform activity, manage operations and maintain a secure developer ecosystem.
          Metrics are actual platform counts; every action is permission-checked and audited.
        </p>
      </div>
      <div className="flex flex-col items-end gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Select aria-label="Date range" value={range} onChange={(e) => setRange(e.target.value)} className="w-auto">
            {["Last 7 Days", "Last 30 Days", "Last 90 Days"].map((r) => <option key={r}>{r}</option>)}
          </Select>
          <Btn onClick={refresh}><RefreshCw size={15} /> Refresh</Btn>
          <Btn onClick={() => setExportOpen(true)}><Download size={15} /> Export Report</Btn>
          <QuickAdminActions />
        </div>
        <p className="text-xs text-muted">Last updated: {lastUpdated}</p>
      </div>
    </div>
  );
}
