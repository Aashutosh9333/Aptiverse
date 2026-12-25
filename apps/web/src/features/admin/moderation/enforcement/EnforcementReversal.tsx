"use client";
import { useState } from "react";
import { Btn, Field, Textarea } from "../components/moderation-ui";
import { reversalSchema } from "../validation/enforcementAction.schema";
import { useModerationStore } from "../store/moderation-ui.store";
export function EnforcementReversal({ enforcementId }: { enforcementId: string }) {
  const reverseEnforcement = useModerationStore((s) => s.reverseEnforcement);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  if (!open) return <Btn onClick={() => setOpen(true)}>Reverse Enforcement</Btn>;
  const submit = () => {
    const parsed = reversalSchema.safeParse({ reason });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Explain the reversal"); return; }
    reverseEnforcement(enforcementId, reason);
  };
  return (
    <div className="mt-2 space-y-2">
      <Field label="Reversal reason" error={error ?? undefined}>
        <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <div className="flex gap-2"><Btn variant="primary" onClick={submit}>Confirm Reversal</Btn><Btn onClick={() => setOpen(false)}>Cancel</Btn></div>
    </div>
  );
}
