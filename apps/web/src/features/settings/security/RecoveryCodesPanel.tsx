"use client";
import { useState } from "react";
import { Btn, Field, Input } from "../components/SettingsCard";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
export function RecoveryCodesPanel({ onDone }: { onDone: () => void }) {
  const setToast = useSettingsStore((s) => s.setToast);
  const [password, setPassword] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const generate = async () => {
    setBusy(true); setError("");
    try {
      const result = await settingsApi.backupCodes(password);
      setCodes(result.backupCodes);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate codes.");
    } finally { setBusy(false); }
  };
  const copy = async () => {
    await navigator.clipboard?.writeText((codes ?? []).join("\n")).catch(() => undefined);
    setToast("Recovery codes copied.");
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob(
      [`Aptiverse recovery codes\n${(codes ?? []).join("\n")}`], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url; a.download = "aptiverse-recovery-codes.txt"; a.click();
    URL.revokeObjectURL(url);
  };
  if (!codes) return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Recovery codes let you sign in if you lose your authenticator. Generating a new set invalidates any previous codes. Store them somewhere safe — they are shown only once.</p>
      <Field label="Password" error={error}>
        <Input type="password" autoComplete="current-password" value={password}
          onChange={(e) => setPassword(e.target.value)} /></Field>
      <Btn variant="primary" className="w-full" onClick={generate} disabled={busy || !password}>
        {busy ? "Generating…" : "Generate Recovery Codes"}</Btn>
    </div>
  );
  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 gap-2 rounded-xl bg-surface-subtle p-4 font-mono text-sm text-ink">
        {codes.map((c) => <li key={c}>{c}</li>)}
      </ul>
      <p className="text-xs text-warning-strong">Save these now. They will not be shown again.</p>
      <div className="flex gap-2"><Btn className="flex-1" onClick={copy}>Copy Codes</Btn>
      <Btn className="flex-1" onClick={download}>Download</Btn></div>
      <Btn variant="primary" className="w-full" onClick={onDone}>I Saved My Codes</Btn>
    </div>
  );
}
