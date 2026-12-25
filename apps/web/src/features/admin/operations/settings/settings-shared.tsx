"use client";
import type { ReactNode } from "react";
import { Toggle } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { settingsKeyFor, useOperationsStore } from "../store/operations-ui.store";
import type { PlatformSettingsState } from "../types/operations.types";

/** Typed platform config: PATCH /admin/config, server-validated + audited.
 *  Sensitive keys need MFA + recent auth (server-enforced). */
export function useSaveSettings() {
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  return (patch: Partial<PlatformSettingsState>, label: string, production = false) => {
    const changes = Object.fromEntries(Object.entries(patch)
      .filter(([field]) => field !== "autoHideReported")
      .map(([field, value]) => [
        settingsKeyFor(field as keyof PlatformSettingsState), value,
      ]));
    if (!Object.keys(changes).length) {
      setToast("Auto-hide does not exist: report volume never auto-enforces. The threshold only raises case priority.");
      return;
    }
    const apply = (reason: string) => runAdminAction(setToast, logAudit, () =>
      adminApi.updateConfig(sensitiveBody({ changes, reason })),
      `${label} saved (audited).`);
    if (production) {
      requestSensitive({
        title: `Apply ${label} to production?`,
        description: "This changes live platform behaviour for all users.",
        actionLabel: "Apply to production", requireRecentAuth: true,
        onConfirm: apply,
      });
    } else {
      void apply(`${label} update from operations console.`);
    }
  };
}

export function SettingToggleRow({ label, desc, checked, onChange }: {
  label: string; desc: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[10px] border border-border px-3 py-2.5">
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="text-xs text-muted">{desc}</p>
      </div>
      <Toggle label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

export function SettingsGroup({ children }: { children: ReactNode }) {
  return <div className="space-y-3">{children}</div>;
}
