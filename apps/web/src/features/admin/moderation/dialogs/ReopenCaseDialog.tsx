"use client";
import { useState } from "react";
import { Dialog, Btn, Field, Textarea } from "../components/moderation-ui";
import { reopenCaseSchema } from "../validation/moderationCase.schema";
import { useModerationStore } from "../store/moderation-ui.store";
export function ReopenCaseDialog() {
  const dialog = useModerationStore((s) => s.dialog);
  const close = useModerationStore((s) => s.closeOverlays);
  const reopenCase = useModerationStore((s) => s.reopenCase);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  if (dialog !== "reopen") return null;
  const submit = () => {
    const parsed = reopenCaseSchema.safeParse({ reason });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Explain the reopening"); return; }
    reopenCase(reason);
  };
  return (
    <Dialog title="Reopen Case" onClose={close}>
      <div className="space-y-3">
        <Field label="Reason for reopening"><Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
          placeholder="New evidence, appeal outcome, or an error in the original decision…" /></Field>
        {error ? <p className="text-sm text-error-strong">{error}</p> : null}
        <div className="flex gap-2"><Btn variant="primary" onClick={submit}>Reopen Case</Btn><Btn onClick={close}>Cancel</Btn></div>
      </div>
    </Dialog>
  );
}
