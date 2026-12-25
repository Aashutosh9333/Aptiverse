"use client";
import { useState } from "react";
import { Badge, Btn, Card, Cell, DataTable, Row, SampleNote } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import { EffectivePermissions } from "./EffectivePermissions";
import { PermissionMatrix } from "./PermissionMatrix";
import { RoleAssignmentDialog } from "./RoleAssignmentDialog";
import { RoleEditor } from "./RoleEditor";

/** State P30-Q: roles & permissions. */
export function RoleManagement() {
  const assignments = useOperationsStore((s) => s.assignments);
  const roles = useOperationsStore((s) => s.roles);
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const [assignOpen, setAssignOpen] = useState(false);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Roles & Permissions</h2>
        <p className="mt-1 text-sm text-muted">Granular RBAC with least privilege. Sensitive operations remain audited for every role.</p>
      </div>
      <SampleNote />
      <PermissionMatrix />
      <EffectivePermissions />
      <RoleEditor />
      <Card title="Role Assignments"
        action={<Btn variant="primary" onClick={() => setAssignOpen(true)}>Assign role</Btn>}>
        <DataTable head={["Admin", "Role", "Scope", "Assigned", "By", "Actions"]}>
          {assignments.map((a) => (
            <Row key={a.id}>
              <Cell><span className="font-semibold">{a.adminName}</span><br /><span className="text-xs text-muted">{a.email}</span></Cell>
              <Cell><Badge>{a.roleName ?? roles.find((r) => r.key === a.roleId)?.name ?? a.roleId}</Badge></Cell>
              <Cell>{a.scope}</Cell>
              <Cell className="text-muted">{a.assignedAt}</Cell>
              <Cell>{a.assignedBy}</Cell>
              <Cell>
                <Btn className="!px-2.5 !py-1 text-xs" variant="danger" onClick={() => requestSensitive({
                  title: `Revoke role from ${a.adminName}?`,
                  description: "Admin access ends immediately; active sessions are revoked.",
                  actionLabel: "Revoke role", danger: true, requireRecentAuth: true,
                  onConfirm: (reason) => runAdminAction(setToast, logAudit, () =>
                    adminApi.revokeAssignment(a.id, sensitiveBody({ reason })),
                    `Role revoked from ${a.adminName} (audited; final super admin is protected).`),
                })}>Revoke</Btn>
              </Cell>
            </Row>
          ))}
        </DataTable>
      </Card>
      {assignOpen ? <RoleAssignmentDialog onClose={() => setAssignOpen(false)} /> : null}
    </div>
  );
}
