"use client";
import { useState } from "react";
import { Dialog, Btn, Field, Select, Textarea } from "../components/moderation-ui";
import { escalateCaseSchema } from "../validation/moderationCase.schema";
import { useModerationStore } from "../store/moderation-ui.store";
export function EscalateCaseDialog() {
  const dialog = useModerationStore((s) => s.dialog);
  const close = useModerationStore((s) => s.closeOverlays);
  const escalate = useModerationStore((s) => s.escalate);
  const [team, setTeam] = useState("Trust & Safety Specialists");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  if (dialog !== "escalate") return null;
  const submit = () => {
    const parsed = escalateCaseSchema.safeParse({ team, reason });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the form"); return; }
    escalate(team, reason);
  };
  return (
    <Dialog title="Escalate Case" onClose={close}>
      <div className="space-y-3">
        <Field label="Escalation team"><Select value={team} onChange={(e) => setTeam(e.target.value)}>
          <option>Trust &amp; Safety Specialists</option><option>Legal Review</option><option>Platform Security</option>
        </Select></Field>
        <Field label="Reason"><Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
          placeholder="Alleged financial harm, multiple reporters, unverified organization…" /></Field>
        {error ? <p className="text-sm text-error-strong">{error}</p> : null}
        <div className="flex gap-2"><Btn variant="primary" onClick={submit}>Escalate</Btn><Btn onClick={close}>Cancel</Btn></div>
      </div>
    </Dialog>
  );
}
