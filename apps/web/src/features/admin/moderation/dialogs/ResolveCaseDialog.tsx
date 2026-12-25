"use client";
import { useState } from "react";
import { Dialog, Btn, Field, Textarea } from "../components/moderation-ui";
import { resolveCaseSchema } from "../validation/moderationCase.schema";
import { useModerationStore } from "../store/moderation-ui.store";
export function ResolveCaseDialog() {
  const dialog = useModerationStore((s) => s.dialog);
  const close = useModerationStore((s) => s.closeOverlays);
  const resolveCase = useModerationStore((s) => s.resolveCase);
  const [resolution, setResolution] = useState("");
  const [notifyParties, setNotifyParties] = useState(true);
  const [error, setError] = useState<string | null>(null);
  if (dialog !== "resolve") return null;
  const submit = () => {
    const parsed = resolveCaseSchema.safeParse({ resolution, notifyParties });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Summarize the resolution"); return; }
    resolveCase(resolution);
  };
  return (
    <Dialog title="Resolve Case" onClose={close}>
      <div className="space-y-3">
        <Field label="Resolution summary"><Textarea rows={3} value={resolution} onChange={(e) => setResolution(e.target.value)} /></Field>
        <label className="flex items-start gap-2 text-sm text-ink">
          <input type="checkbox" checked={notifyParties} onChange={(e) => setNotifyParties(e.target.checked)} className="mt-0.5 h-4 w-4" />
          Notify reporters and the organization of the outcome
        </label>
        {error ? <p className="text-sm text-error-strong">{error}</p> : null}
        <div className="flex gap-2"><Btn variant="primary" onClick={submit}>Resolve Case</Btn><Btn onClick={close}>Cancel</Btn></div>
      </div>
    </Dialog>
  );
}
