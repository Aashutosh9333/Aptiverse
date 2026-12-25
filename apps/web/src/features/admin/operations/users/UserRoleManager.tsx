"use client";
import { useState } from "react";
import { Badge, Btn, Select } from "../components/ops-ui";
import { useAdminPermissions } from "../hooks/useAdminPermissions";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { AdminUser } from "../types/operations.types";

const PLATFORM_ROLES = ["SUPER_ADMIN", "PLATFORM_ADMIN", "MODERATOR", "SUPPORT_AGENT", "AUDITOR"];

/** Platform-role assignment (RBAC). Server: super admin + MFA + recent auth. */
export function UserRoleManager({ user }: { user: AdminUser }) {
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const assignments = useOperationsStore((s) => s.assignments);
  const { hasPerm } = useAdminPermissions();
  const mine = assignments.filter((a) => a.userId === user.id && !a.revokedAt);
  const [role, setRole] = useState("MODERATOR");
  const canAssign = hasPerm("admin.roles.assign");
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Account role <Badge>{user.role}</Badge>
        {mine.length ? <> · Platform: {mine.map((a) => <Badge key={a.id}>{a.roleName ?? a.roleId}</Badge>)}</> : " · No platform role"}</p>
      <div className="flex gap-2">
        <Select aria-label="Platform role to assign" value={role} onChange={(e) => setRole(e.target.value)}>
          {PLATFORM_ROLES.map((r) => <option key={r}>{r}</option>)}
        </Select>
        <Btn disabled={!canAssign} onClick={() =>
          requestSensitive({
            title: `Assign ${role} to ${user.name}?`,
            description: "Privileged role assignment needs MFA + recent authentication and is audited. You cannot grant roles to yourself.",
            actionLabel: "Assign role", requireRecentAuth: true,
            onConfirm: (reason) => runAdminAction(setToast, logAudit, () =>
              adminApi.assignRole(sensitiveBody({ userId: user.id, roleKey: role, reason })),
              `${role} assigned to ${user.name} (audited).`),
          })}>Assign</Btn>
      </div>
      {!canAssign ? <p className="text-xs text-muted">Only a super admin can assign platform roles (server-enforced).</p> : null}
    </div>
  );
}
