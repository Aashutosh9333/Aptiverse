"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, Input, Select } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { AdminRoleId } from "../types/admin.types";
import { inviteAdminSchema } from "../validation/adminAction.schema";

export function InviteAdministratorDialog() {
  const open = useOperationsStore((s) => s.inviteOpen);
  const setOpen = useOperationsStore((s) => s.setInviteOpen);
  const roles = useOperationsStore((s) => s.roles);
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState<AdminRoleId>("MODERATOR");
  const [scope, setScope] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (!open) return null;

  const submit = () => {
    const parsed = inviteAdminSchema.safeParse({ email, roleId, scope });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setOpen(false);
    requestSensitive({
      title: "Invite administrator?",
      description: `Grant ${roles.find((r) => r.key === roleId)?.name ?? roleId} access to ${email} (${scope}). The user must already have an account; least privilege applies.`,
      actionLabel: "Assign role",
      requireRecentAuth: true,
      onConfirm: (reason) => runAdminAction(setToast, logAudit, () =>
        adminApi.assignRole(sensitiveBody({
          email, roleKey: roleId, reason: `${reason} Scope: ${scope}`,
        })), `Role assigned to ${email} (audited). There is no public admin signup — the user must register first.`),
    });
  };

  return (
    <DialogShell title="Invite Administrator" desc="Grant scoped admin access to an existing account. No public admin signup." onClose={() => setOpen(false)}>
      <div className="space-y-4">
        <Field label="Email" error={errors.email}>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@aptiverse.example" />
        </Field>
        <Field label="Role" error={errors.roleId}>
          <Select value={roleId} onChange={(e) => setRoleId(e.target.value as AdminRoleId)}>
            {roles.map((r) => <option key={r.id} value={r.key}>{r.name}</option>)}
          </Select>
        </Field>
        <Field label="Access scope" error={errors.scope}>
          <Input value={scope} onChange={(e) => setScope(e.target.value)} placeholder="e.g. Community + hiring reports" />
        </Field>
        <div className="flex justify-end gap-2">
          <Btn onClick={() => setOpen(false)}>Cancel</Btn>
          <Btn variant="primary" onClick={submit}>Continue</Btn>
        </div>
      </div>
    </DialogShell>
  );
}
