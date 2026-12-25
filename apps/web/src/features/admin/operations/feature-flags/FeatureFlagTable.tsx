"use client";
import { Badge, Btn, Cell, DataTable, EmptyState, Row, Toggle } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { FeatureFlag } from "../types/operations.types";

export function FeatureFlagTable({ flags, onEdit }: { flags: FeatureFlag[]; onEdit: (f: FeatureFlag) => void }) {
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);

  const toggle = (flag: FeatureFlag, next: boolean) => {
    const apply = (reason: string) => runAdminAction(setToast, logAudit, () =>
      adminApi.updateFlag(flag.key, sensitiveBody({
        enabled: next,
        rolloutPercent: next ? Math.max(flag.rollout, 10) : 0, version: flag.version ?? 1,
        reason,
      })), `Flag ${flag.key} ${next ? "enabled" : "disabled"} (audited).`);
    if (flag.environment === "Production") {
      requestSensitive({
        title: `${next ? "Enable" : "Disable"} ${flag.key} in Production?`,
        description: flag.description,
        actionLabel: next ? "Enable in production" : "Disable in production",
        danger: !next, requireRecentAuth: true,
        onConfirm: apply,
      });
    } else {
      void apply("Staging toggle from operations console.");
    }
  };

  if (flags.length === 0) return <EmptyState title="No feature flags" desc="No flags match this filter." />;
  return (
    <DataTable head={["Flag", "Environment", "Rollout", "Enabled", "Updated", "Actions"]}>
      {flags.map((f) => (
        <Row key={f.id}>
          <Cell>
            <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-xs font-semibold text-ink">{f.key}</code>
            <br /><span className="text-xs text-muted">{f.name} — {f.description}</span>
          </Cell>
          <Cell><Badge tone={f.environment === "Production" ? "error" : "muted"}>{f.environment}</Badge></Cell>
          <Cell>{f.enabled ? `${f.rollout}%` : "0%"}</Cell>
          <Cell><Toggle label={`Toggle ${f.key}`} checked={f.enabled} onChange={(v) => toggle(f, v)} /></Cell>
          <Cell className="text-muted">{f.updatedAt}<br /><span className="text-xs">{f.updatedBy}</span></Cell>
          <Cell><Btn className="!px-2.5 !py-1 text-xs" onClick={() => onEdit(f)}>Edit</Btn></Cell>
        </Row>
      ))}
    </DataTable>
  );
}
