"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, Input, Select } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { AdminRoleId } from "../types/admin.types";
import { roleAssignmentSchema } from "../validation/role.schema";

export function RoleAssignmentDialog({ onClose }: { onClose: () => void }) {
  const roles = useOperationsStore((s) => s.roles);
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState<AdminRoleId>("MODERATOR");
  const [scope, setScope] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <DialogShell title="Assign Role" desc="Least privilege: scope the assignment as narrowly as possible." onClose={onClose}>
      <div className="space-y-4">
        <Field label="Admin email" error={errors.email}>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@aptiverse.example" />
        </Field>
        <Field label="Role">
          <Select value={roleId} onChange={(e) => setRoleId(e.target.value as AdminRoleId)}>
            {roles.map((r) => <option key={r.id} value={r.key}>{r.name}</option>)}
          </Select>
        </Field>
        <Field label="Scope" error={errors.scope}>
          <Input value={scope} onChange={(e) => setScope(e.target.value)} placeholder="e.g. Hiring reports only" />
        </Field>
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" onClick={() => {
            const parsed = roleAssignmentSchema.safeParse({ email, roleId, scope });
            if (!parsed.success) {
              setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
              return;
            }
            onClose();
            requestSensitive({
              title: "Assign this role?",
              description: `${email} becomes ${roles.find((r) => r.key === roleId)?.name ?? roleId} (${scope}). The user must already have an account.`,
              actionLabel: "Assign role", requireRecentAuth: true,
              onConfirm: (reason) => runAdminAction(setToast, logAudit, () =>
                adminApi.assignRole(sensitiveBody({
                  email, roleKey: roleId, reason: `${reason} Scope: ${scope}`,
                })), `Role assigned to ${email} (audited; user must already be registered).`),
            });
          }}>Continue</Btn>
        </div>
      </div>
    </DialogShell>
  );
}
