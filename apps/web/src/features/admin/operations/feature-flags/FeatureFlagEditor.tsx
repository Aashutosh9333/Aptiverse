"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, Input, Select, Textarea, Toggle } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { FeatureFlag } from "../types/operations.types";
import { featureFlagSchema } from "../validation/featureFlag.schema";
import { RolloutConfiguration } from "./RolloutConfiguration";

/** Create or edit a flag. Production changes require confirmation + audit. */
export function FeatureFlagEditor({ flag, onClose }: { flag: FeatureFlag | null; onClose: () => void }) {
  const flags = useOperationsStore((s) => s.flags);
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const [key, setKey] = useState(flag?.key ?? "");
  const [name, setName] = useState(flag?.name ?? "");
  const [description, setDescription] = useState(flag?.description ?? "");
  const [enabled, setEnabled] = useState(flag?.enabled ?? false);
  const [rollout, setRollout] = useState(flag?.rollout ?? 0);
  const [environment, setEnvironment] = useState<"Production" | "Staging">(flag?.environment ?? "Staging");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = () => {
    const parsed = featureFlagSchema.safeParse({ key, name, description, rollout, environment });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    if (!flag && flags.some((f) => f.key === key)) { setErrors({ key: "A flag with this key already exists." }); return; }
    const apply = async (reason: string) => {
      if (!flag) {
        setToast("Flags are code-registered; add the key to the server registry first, then edit it here.");
        return;
      }
      const ok = await runAdminAction(setToast, logAudit, () =>
        adminApi.updateFlag(flag.key, sensitiveBody({
          enabled, rolloutPercent: enabled ? rollout : 0, version: flag.version ?? 1,
          environment: environment.toLowerCase(), reason,
        })), `Flag ${key} saved (audited; backend-enforced).`);
      if (ok) onClose();
    };
    if (environment === "Production") {
      requestSensitive({
        title: flag ? `Update production flag ${key}?` : `Create production flag ${key}?`,
        description: `${enabled ? `Enabled for ${rollout}% of users` : "Disabled"} in Production. This is a production change.`,
        actionLabel: "Apply to production", requireRecentAuth: true,
        onConfirm: apply,
      });
    } else {
      void apply("Staging change from operations console.");
    }
  };

  return (
    <DialogShell title={flag ? `Edit ${flag.key}` : "Create Feature Flag"} onClose={onClose} wide>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Key (snake_case)" error={errors.key}>
            <Input value={key} disabled={Boolean(flag)} onChange={(e) => setKey(e.target.value)} placeholder="new_feature_name" />
          </Field>
          <Field label="Name" error={errors.name}>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Human-readable name" />
          </Field>
        </div>
        <Field label="Description" error={errors.description}>
          <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div className="flex items-center justify-between rounded-[10px] border border-border px-3 py-2.5">
          <span className="text-sm font-medium text-ink">Enabled</span>
          <Toggle label="Flag enabled" checked={enabled} onChange={setEnabled} />
        </div>
        <RolloutConfiguration rollout={rollout} setRollout={setRollout} enabled={enabled} />
        <Field label="Environment">
          <Select value={environment} onChange={(e) => setEnvironment(e.target.value as typeof environment)}>
            <option>Staging</option><option>Production</option>
          </Select>
        </Field>
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" onClick={save}>{environment === "Production" ? "Continue" : "Save flag"}</Btn>
        </div>
      </div>
    </DialogShell>
  );
}
