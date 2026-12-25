"use client";
import { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { Btn, DialogShell, Field, Textarea } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import { adminActionSchema } from "../validation/adminAction.schema";
import { RecentAuthForm } from "./RecentAuthenticationDialog";

/**
 * State P30-X: sensitive-action confirmation. Requires a written reason
 * (appended to the audit log by the caller) and, when requested, recent auth.
 */
export function AdminActionConfirmation() {
  const sensitive = useOperationsStore((s) => s.sensitive);
  const clear = useOperationsStore((s) => s.clearSensitive);
  const recentAuthUntil = useOperationsStore((s) => s.recentAuthUntil);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [authed, setAuthed] = useState(false);
  if (!sensitive) return null;

  const needsAuth = Boolean(sensitive.requireRecentAuth) && !authed && recentAuthUntil < Date.now();
  const close = () => { clear(); setReason(""); setError(""); setAuthed(false); };

  return (
    <DialogShell title={sensitive.title} desc={sensitive.description} onClose={close}>
      {needsAuth ? (
        <RecentAuthForm onVerified={() => setAuthed(true)} />
      ) : (
        <div className="space-y-4">
          <p className="flex items-start gap-2 rounded-[10px] bg-warning-soft px-3 py-2 text-sm text-warning-strong">
            <TriangleAlert size={16} className="mt-0.5 shrink-0" />
            This is a sensitive administrative action. Your reason is written to the append-only audit log.
          </p>
          <Field label="Reason (required, audited)" error={error}>
            <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="Why is this action necessary?" />
          </Field>
          <div className="flex justify-end gap-2">
            <Btn onClick={close}>Cancel</Btn>
            <Btn variant={sensitive.danger ? "danger" : "primary"} onClick={() => {
              const parsed = adminActionSchema.safeParse({ reason });
              if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
              sensitive.onConfirm(parsed.data.reason);
              close();
            }}>{sensitive.actionLabel}</Btn>
          </div>
        </div>
      )}
    </DialogShell>
  );
}
