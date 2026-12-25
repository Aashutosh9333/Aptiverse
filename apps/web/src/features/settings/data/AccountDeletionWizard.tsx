"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, Input, Textarea, Toggle } from "../components/SettingsCard";
import { useSettingsStore } from "../store/settings-ui.store";
import { accountDeletionSchema } from "../validation/account-deletion.schema";
// Real lifecycle request: server records deletion_pending with a grace
// period; personal data is deleted/anonymized by the processor after it.
export function AccountDeletionWizard() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  const requestDeletion = useSettingsStore((s) => s.requestDeletion);
  const setToast = useSettingsStore((s) => s.setToast);
  const [step, setStep] = useState(1);
  const [confirmation, setConfirmation] = useState("");
  const [reason, setReason] = useState("");
  const [password, setPassword] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    const parsed = accountDeletionSchema.safeParse({ confirmation, reason, understood });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setBusy(true); setError("");
    try {
      setMessage(await requestDeletion(reason || undefined, password || undefined));
      setStep(3);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not request deletion.");
    } finally { setBusy(false); }
  };
  return (
    <DialogShell title="Delete Account" desc={`Step ${step} of 3`} onClose={closeDialog}>
      {step === 1 ? (
        <div className="space-y-4">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
            <li>Your profile, notes, progress and portfolio are permanently deleted after the grace period.</li>
            <li>Public links stop working and you disappear from search immediately.</li>
            <li>Applications already submitted remain with employers in anonymized form.</li>
            <li>Moderation and organization records that must be retained are kept without your personal details.</li>
            <li>You can cancel during the grace period from Account Management.</li>
          </ul>
          <Btn variant="danger" className="w-full" onClick={() => setStep(2)}>I Understand, Continue</Btn>
          <Btn className="w-full" onClick={closeDialog}>Cancel</Btn>
        </div>
      ) : step === 2 ? (
        <div className="space-y-4">
          <Field label="Why are you leaving? (optional)"><Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <Field label="Type DELETE to confirm" error={error}>
            <Input value={confirmation} onChange={(e) => setConfirmation(e.target.value)} placeholder="DELETE" /></Field>
          <Field label="Password (if asked to reauthenticate)">
            <Input type="password" autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)} /></Field>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-ink">I understand this cannot be undone</p>
            <Toggle label="I understand this cannot be undone" checked={understood} onChange={setUnderstood} />
          </div>
          <div className="flex gap-2"><Btn className="flex-1" onClick={() => setStep(1)}>Back</Btn>
          <Btn variant="danger" className="flex-1" onClick={confirm} disabled={busy}>
            {busy ? "Requesting…" : "Delete My Account"}</Btn></div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning-strong">{message}</p>
          <Btn variant="primary" className="w-full" onClick={() => { closeDialog(); setToast("Account deletion requested."); }}>Done</Btn>
        </div>
      )}
    </DialogShell>
  );
}
