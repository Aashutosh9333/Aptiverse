"use client";
import { Badge, Btn } from "../components/ops-ui";
import { adminApi, runAdminAction } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { AdminUser } from "../types/operations.types";

export function UserSecurityPanel({ user }: { user: AdminUser }) {
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  return (
    <div className="space-y-3 text-sm">
      <p className="flex justify-between"><span className="text-muted">Email verification</span>
        <Badge tone={user.emailVerified ? "success" : "warning"}>
          {user.emailVerified === undefined ? "Hidden for your role" : user.emailVerified ? "Verified" : "Not verified"}
        </Badge></p>
      <p className="flex justify-between"><span className="text-muted">Two-factor auth</span>
        <Badge tone={user.twoFactorEnabled ? "success" : "warning"}>
          {user.twoFactorEnabled === undefined ? "Hidden for your role" : user.twoFactorEnabled ? "Enabled" : "Not enabled"}
        </Badge></p>
      <p className="flex justify-between"><span className="text-muted">Reports against account</span><strong className="text-ink">{user.reports}</strong></p>
      <div className="flex flex-wrap gap-2 pt-1">
        <Btn onClick={() => requestSensitive({
          title: `Revoke all sessions for ${user.name}?`,
          description: "The user is signed out everywhere and must sign in again.",
          actionLabel: "Revoke sessions", danger: true, requireRecentAuth: true,
          onConfirm: (reason) => runAdminAction(setToast, logAudit,
            () => adminApi.revokeSessions(user.id, reason),
            `Sessions revoked for ${user.name} (audited).`),
        })}>Revoke sessions</Btn>
      </div>
      <p className="text-xs text-muted">Password resets are user-initiated from the sign-in page; admins never set user passwords.</p>
    </div>
  );
}
