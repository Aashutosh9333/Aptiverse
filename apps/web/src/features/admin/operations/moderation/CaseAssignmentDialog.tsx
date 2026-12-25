"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, Select } from "../components/ops-ui";
import { adminApi, runAdminAction } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { ModerationCase } from "../types/operations.types";

/** Assign/reassign a case to a real moderator/admin (server-checked). */
export function CaseAssignmentDialog({ item, onClose }: { item: ModerationCase; onClose: () => void }) {
  const assignments = useOperationsStore((s) => s.assignments);
  const actor = useOperationsStore((s) => s.actor);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const eligible = assignments.filter((a) =>
    !a.revokedAt && ["MODERATOR", "PLATFORM_ADMIN", "SUPER_ADMIN"].includes(a.roleId));
  const [assigneeId, setAssigneeId] = useState(eligible[0]?.userId ?? actor?.userId ?? "");
  return (
    <DialogShell title={`Assign ${item.id}`} desc={`${item.title} · ${item.priority} priority · ${item.reports} reports`} onClose={onClose}>
      <div className="space-y-4">
        <Field label="Assignee">
          <Select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
            {actor ? <option value={actor.userId}>Claim myself ({actor.name})</option> : null}
            {eligible.map((a) => (
              <option key={a.id} value={a.userId}>{a.adminName} — {a.roleName ?? a.roleId}</option>
            ))}
          </Select>
        </Field>
        {eligible.length === 0 ? (
          <p className="text-xs text-muted">No moderator assignments found; you can claim the case yourself if your role allows.</p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" disabled={!assigneeId} onClick={async () => {
            const ok = await runAdminAction(setToast, logAudit, () =>
              adminApi.assignCase(item.id, {
                action: assigneeId === actor?.userId ? "claim" : "assign",
                assigneeId, reason: "Assigned from operations console.",
              }), `Case assigned (audited).`);
            if (ok) onClose();
          }}>Assign case</Btn>
        </div>
      </div>
    </DialogShell>
  );
}
