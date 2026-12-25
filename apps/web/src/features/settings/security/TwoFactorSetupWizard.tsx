"use client";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Btn, DialogShell, Field, Input } from "../components/SettingsCard";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
import { totpSchema } from "../validation/password.schema";

// Real Better Auth TOTP enrolment: password -> totpURI + backup codes
// (shown once) -> verify 6-digit code -> enabled. Not active before verify.
export function TwoFactorSetupWizard() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  const refresh = useSettingsStore((s) => s.refresh);
  const setToast = useSettingsStore((s) => s.setToast);
  const [step, setStep] = useState(1);
  const [password, setPassword] = useState("");
  const [totpURI, setTotpURI] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const begin = async () => {
    setBusy(true); setError("");
    try {
      const result = await settingsApi.enableTwoFactor(password);
      setTotpURI(result.totpURI);
      setBackupCodes(result.backupCodes);
      setStep(2);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start setup.");
    } finally { setBusy(false); }
  };
  const verify = async () => {
    const parsed = totpSchema.safeParse({ code });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setBusy(true); setError("");
    try {
      await settingsApi.verifyTwoFactor(code);
      await refresh().catch(() => {});
      setStep(3);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That code did not verify.");
    } finally { setBusy(false); }
  };
  const secret = totpURI ? new URL(totpURI).searchParams.get("secret") : null;
  return (
    <DialogShell title="Two-Factor Authentication" desc={`Step ${step} of 3`} onClose={closeDialog}>
      <ol className="mb-4 flex gap-1.5" aria-label="Setup progress">
        {[1, 2, 3].map((i) => <li key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary-filled" : "bg-surface-subtle"}`} />)}
      </ol>
      {step === 1 ? (
        <div className="space-y-4">
          <p className="text-sm text-muted">Confirm your password, then scan the QR code with an authenticator app (Google Authenticator, Authy, 1Password).</p>
          <Field label="Password" error={error}>
            <Input type="password" autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)} /></Field>
          <Btn variant="primary" className="w-full" onClick={begin} disabled={busy || !password}>
            {busy ? "Starting…" : "Continue"}</Btn>
        </div>
      ) : step === 2 ? (
        <div className="space-y-4">
          {totpURI ? (
            <div className="mx-auto w-fit rounded-xl bg-white p-3">
              <QRCodeSVG value={totpURI} size={176} aria-label="Two-factor QR code" />
            </div>
          ) : null}
          {secret ? <p className="break-all text-center font-mono text-xs text-muted">Manual key: {secret}</p> : null}
          <Field label="6-digit code from your app" error={error}>
            <Input inputMode="numeric" maxLength={6} value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="123456" /></Field>
          <p className="text-xs text-muted">Two-factor is not active until this code verifies.</p>
          <Btn variant="primary" className="w-full" onClick={verify} disabled={busy}>
            {busy ? "Verifying…" : "Verify & Enable"}</Btn>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="rounded-xl bg-success-soft p-3 text-sm text-success-strong">
            Two-factor authentication is enabled. Save these recovery codes now — they are shown only once and each works once.</p>
          <ul className="grid grid-cols-2 gap-2 rounded-xl bg-surface-subtle p-4 font-mono text-sm text-ink">
            {backupCodes.map((c) => <li key={c}>{c}</li>)}
          </ul>
          <Btn variant="primary" className="w-full"
            onClick={() => { closeDialog(); setToast("Two-factor authentication enabled."); }}>Done</Btn>
        </div>
      )}
    </DialogShell>
  );
}
