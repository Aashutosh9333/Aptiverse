"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, Input } from "../components/SettingsCard";
import { useAccountProfile } from "../hooks/useAccountProfile";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
import { emailSchema } from "../validation/profile.schema";
export function ChangeEmailDialog() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  const setToast = useSettingsStore((s) => s.setToast);
  const { email } = useAccountProfile();
  const [next, setNext] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const parsed = emailSchema.safeParse({ email: next });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    if (next.toLowerCase() === email.toLowerCase()) { setError("This is already your primary email."); return; }
    setBusy(true); setError("");
    try {
      const result = await settingsApi.changeEmail(next, password || undefined);
      closeDialog(); setToast(result.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start email change.");
    } finally { setBusy(false); }
  };
  return (
    <DialogShell title="Change Email" desc={`Current: ${email}. The new address activates only after verification; your current email stays active until then.`} onClose={closeDialog}>
      <div className="space-y-4">
        <Field label="New Email Address" error={error}>
          <Input type="email" value={next} onChange={(e) => setNext(e.target.value)} placeholder="you@example.com" autoFocus /></Field>
        <Field label="Password (if asked to reauthenticate)">
          <Input type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} /></Field>
        <div className="flex gap-2"><Btn className="flex-1" onClick={closeDialog}>Cancel</Btn>
        <Btn variant="primary" className="flex-1" onClick={submit} disabled={busy}>
          {busy ? "Sending…" : "Send Verification"}</Btn></div>
      </div>
    </DialogShell>
  );
}
