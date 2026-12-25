"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Dialog, Btn, Field, Select, Textarea } from "../components/moderation-ui";
import { assignCaseSchema } from "../validation/moderationCase.schema";
import { useModerationStore } from "../store/moderation-ui.store";

interface Assignee { userId: string; label: string }

/** Assign to a real moderator/admin, or claim. Server checks the role. */
export function AssignCaseDialog() {
  const dialog = useModerationStore((s) => s.dialog);
  const close = useModerationStore((s) => s.closeOverlays);
  const assign = useModerationStore((s) => s.assign);
  const [assignees, setAssignees] = useState<Assignee[]>([]);
  const [assignee, setAssignee] = useState("me");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (dialog !== "assign") return;
    api<{ items: Array<{ userId: string; adminName: string; roleId: string; revokedAt: string | null }> }>(
      "/api/v1/admin/role-assignments",
    ).then(({ items }) => setAssignees(items
      .filter((a) => !a.revokedAt && ["MODERATOR", "PLATFORM_ADMIN", "SUPER_ADMIN"].includes(a.roleId))
      .map((a) => ({ userId: a.userId, label: `${a.adminName} — ${a.roleId}` }))))
      .catch(() => setAssignees([]));
  }, [dialog]);
  if (dialog !== "assign") return null;
  const submit = () => {
    const parsed = assignCaseSchema.safeParse({ assignee, reason });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the form"); return; }
    assign(assignee, reason);
  };
  return (
    <Dialog title="Assign Case" onClose={close}>
      <div className="space-y-3">
        <Field label="Assignee"><Select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <option value="me">Claim myself</option>
          {assignees.map((a) => <option key={a.userId} value={a.userId}>{a.label}</option>)}
        </Select></Field>
        <Field label="Reason"><Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        {error ? <p className="text-sm text-error-strong">{error}</p> : null}
        <div className="flex gap-2"><Btn variant="primary" onClick={submit}>Assign Case</Btn><Btn onClick={close}>Cancel</Btn></div>
        <p className="text-xs text-muted">Assignment is atomic and audited; a conflicting claim is rejected, never silently overwritten.</p>
      </div>
    </Dialog>
  );
}
