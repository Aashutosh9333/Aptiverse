"use client";
import { useState } from "react";
import { Badge, Btn, Card, Field, Input, Textarea } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import { roleSchema } from "../validation/role.schema";

export function RoleEditor() {
  const roles = useOperationsStore((s) => s.roles);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <Card title="Roles" desc="System roles from the authoritative matrix. Custom roles start with no permissions and can never exceed your own.">
      <ul className="mb-5 divide-y divide-border/60">
        {roles.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="min-w-[200px] flex-1">
              <p className="font-semibold text-ink">{r.name} {r.system ? <Badge tone="muted">system</Badge> : <Badge>custom</Badge>}</p>
              <p className="text-sm text-muted">{r.description}</p>
            </div>
            <span className="text-sm text-muted">{r.members} members</span>
          </li>
        ))}
      </ul>
      <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
        <Field label="New role name" error={errors.name}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Content Reviewer" />
        </Field>
        <Field label="Description" error={errors.description}>
          <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What may this role do?" />
        </Field>
      </div>
      <div className="mt-3 flex justify-end">
        <Btn variant="primary" onClick={async () => {
          const parsed = roleSchema.safeParse({ name, description });
          if (!parsed.success) {
            setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
            return;
          }
          const ok = await runAdminAction(setToast, logAudit, () =>
            adminApi.createRole(sensitiveBody({
              name: parsed.data.name, description: parsed.data.description,
              permissions: [], reason: "Custom role created from operations console.",
            })), `Role “${parsed.data.name}” created with no permissions (audited).`);
          if (ok) { setName(""); setDescription(""); setErrors({}); }
        }}>Create role</Btn>
      </div>
    </Card>
  );
}
