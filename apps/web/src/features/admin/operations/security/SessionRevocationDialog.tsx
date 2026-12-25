"use client";
import { Btn, DialogShell } from "../components/ops-ui";
import { adminApi, runAdminAction } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { SecurityEvent } from "../types/audit.types";

export function SessionRevocationDialog({ event, onClose }: { event: SecurityEvent; onClose: () => void }) {
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  return (
    <DialogShell title="Revoke sessions?" desc={`Subject: ${event.subject}. All active sessions for this subject are revoked server-side.`} onClose={onClose}>
      <div className="flex justify-end gap-2">
        <Btn onClick={onClose}>Cancel</Btn>
        <Btn variant="danger" onClick={() => {
          onClose();
          requestSensitive({
            title: "Confirm session revocation",
            description: event.detail,
            actionLabel: "Revoke sessions", danger: true, requireRecentAuth: true,
            onConfirm: (reason) => runAdminAction(setToast, logAudit,
              () => adminApi.revokeSessions(event.userId ?? "", reason),
              "Sessions revoked server-side (audited)."),
          });
        }}>Continue</Btn>
      </div>
    </DialogShell>
  );
}
