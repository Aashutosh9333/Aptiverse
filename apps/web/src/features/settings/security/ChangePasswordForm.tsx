"use client";
import { useState } from "react";
import { Btn, Field, Input } from "../components/SettingsCard";
import { changePasswordSchema, passwordStrength } from "../validation/password.schema";
import { settingsApi } from "../services/settings.api";
import { useSettingsStore } from "../store/settings-ui.store";
export function ChangePasswordForm({ onDone }: { onDone: () => void }) {
  const hasPassword = useSettingsStore((s) => s.security.hasPassword);
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const strength = passwordStrength(form.next);
  const submit = async () => {
    if (hasPassword) {
      const parsed = changePasswordSchema.safeParse(form);
      if (!parsed.success) {
        const errs: Record<string, string> = {};
        for (const i of parsed.error.issues) errs[String(i.path[0])] = i.message;
        setErrors(errs); return;
      }
    } else if (form.next.length < 8 || form.next !== form.confirm) {
      setErrors({ next: "Use at least 8 characters and confirm it matches." }); return;
    }
    setErrors({}); setBusy(true);
    try {
      if (hasPassword) await settingsApi.changePassword(form.current, form.next);
      else await settingsApi.setPassword(form.next);
      onDone();
    } catch (e) {
      setErrors({ current: e instanceof Error ? e.message : "Could not change password." });
    } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      {hasPassword ? (
        <Field label="Current Password" error={errors.current}>
          <Input type="password" autoComplete="current-password" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} /></Field>
      ) : <p className="text-sm text-muted">You sign in with a connected account. Set a password to also sign in with email.</p>}
      <Field label="New Password" error={errors.next}>
        <Input type="password" autoComplete="new-password" value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} /></Field>
      <div aria-live="polite">
        <div className="flex gap-1">{[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < strength.score ? "bg-success" : "bg-surface-subtle"}`} />))}</div>
        <p className="mt-1 text-xs text-muted">Strength: {form.next ? strength.label : "—"} · at least 8 characters; longer is better.</p>
      </div>
      <Field label="Confirm New Password" error={errors.confirm}>
        <Input type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} /></Field>
      <p className="text-xs text-muted">Other sessions are revoked when your password changes.</p>
      <Btn variant="primary" className="w-full" onClick={submit} disabled={busy}>
        {busy ? "Saving…" : hasPassword ? "Change Password" : "Set Password"}</Btn>
    </div>
  );
}
