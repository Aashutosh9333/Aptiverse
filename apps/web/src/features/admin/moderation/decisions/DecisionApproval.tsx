"use client";
import { useState } from "react";
import { Card, Btn, Field, Textarea, Badge } from "../components/moderation-ui";
import { approvalSchema } from "../validation/moderationDecision.schema";
import { useModerationStore } from "../store/moderation-ui.store";
export function DecisionApproval() {
  const decisions = useModerationStore((s) => s.decisions);
  const decideApproval = useModerationStore((s) => s.decideApproval);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pending = decisions.find((d) => d.approvalStatus === "Pending Approval");
  if (!pending) return null;
  const submit = (approved: boolean) => {
    const parsed = approvalSchema.safeParse({ note });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Add a note"); return; }
    decideApproval(pending.id, approved, note); setNote("");
  };
  return (
    <Card title="Decision Approval Required" action={<Badge tone="warning">Independent approver</Badge>}>
      <p className="text-sm text-ink">
        <span className="font-semibold">{pending.action}</span> recorded by {pending.recordedBy} needs approval
        from a second authorized administrator before enforcement. The recorder cannot approve their own decision.
      </p>
      <p className="mt-2 text-sm text-muted">{pending.rationale}</p>
      <div className="mt-3 space-y-3">
        <Field label="Approval note" error={error ?? undefined}>
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <div className="flex gap-2">
          <Btn variant="primary" onClick={() => submit(true)}>Approve &amp; Enforce</Btn>
          <Btn variant="danger" onClick={() => submit(false)}>Reject Decision</Btn>
        </div>
        <p className="text-xs text-muted">Separation of duties is enforced server-side: the requester cannot approve, MFA + recent auth required.</p>
      </div>
    </Card>
  );
}
