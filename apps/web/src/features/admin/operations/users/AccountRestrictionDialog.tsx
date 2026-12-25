"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, Input, Select, Textarea } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { AdminUser } from "../types/operations.types";
import { restrictionSchema } from "../validation/adminAction.schema";

export function AccountRestrictionDialog({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const [kind, setKind] = useState<"Restricted" | "Suspended">("Restricted");
  const [reason, setReason] = useState("");
  const [days, setDays] = useState(14);
  const [errors, setErrors] = useState<Record<string, string>>({});

  return (
    <DialogShell title={`Restrict ${user.name}`} desc="Restrictions are time-boxed, appealable and audited. The user is notified with the reason." onClose={onClose}>
      <div className="space-y-4">
        <Field label="Restriction type">
          <Select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option>Restricted</option><option>Suspended</option>
          </Select>
        </Field>
        <Field label="Duration (days)" error={errors.durationDays}>
          <Input type="number" min={1} max={365} value={days} onChange={(e) => setDays(Number(e.target.value))} />
        </Field>
        <Field label="Reason shown to user" error={errors.reason}>
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Policy violated and evidence summary…" />
        </Field>
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn variant="danger" onClick={() => {
            const parsed = restrictionSchema.safeParse({ kind, reason, durationDays: days });
            if (!parsed.success) {
              setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
              return;
            }
            onClose();
            requestSensitive({
              title: `${kind === "Suspended" ? "Suspend" : "Restrict"} ${user.name}?`,
              description: `${kind} for ${days} days. Reason: ${reason}`,
              actionLabel: kind === "Suspended" ? "Suspend account" : "Restrict account",
              danger: true, requireRecentAuth: true,
              onConfirm: (auditReason) => runAdminAction(setToast, logAudit, () =>
                adminApi.enforceUser(user.id, sensitiveBody({
                  kind: kind === "Suspended" ? "TEMP_SUSPENSION" : "RESTRICT_PROFILE",
                  reason: `${reason} (audit: ${auditReason})`, durationDays: days,
                })),
                `${user.name} ${kind.toLowerCase()} for ${days} days (audited, appealable).`),
            });
          }}>Continue</Btn>
        </div>
      </div>
    </DialogShell>
  );
}
