"use client";
import { useState } from "react";
import { Btn, Field, Input } from "../components/SettingsCard";
export function ReauthenticationForm({ onConfirm, onCancel }: {
  onConfirm: (password: string) => void; onCancel: () => void;
}) {
  const [password, setPassword] = useState("");
  const submit = () => onConfirm(password);
  return (
    <div className="space-y-4">
      <Field label="Password">
        <Input type="password" autoComplete="current-password" value={password} autoFocus
          onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} /></Field>
      <p className="text-xs text-muted">Sensitive actions require recent authentication. Your password is verified by the server and never stored.</p>
      <div className="flex gap-2"><Btn className="flex-1" onClick={onCancel}>Cancel</Btn>
      <Btn variant="primary" className="flex-1" onClick={submit}>Confirm</Btn></div>
    </div>
  );
}
