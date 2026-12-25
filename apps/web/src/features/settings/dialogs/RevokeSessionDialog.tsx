"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, Input } from "../components/SettingsCard";
import { useActiveSessions } from "../hooks/useActiveSessions";
import { useSettingsStore } from "../store/settings-ui.store";
export function RevokeSessionDialog() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  const payload = useSettingsStore((s) => s.dialogPayload);
  const { sessions, revokeSession } = useActiveSessions();
  const session = sessions.find((s) => s.id === payload);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const confirm = async () => {
    if (!payload) return;
    try {
      await revokeSession(payload, password || undefined);
      closeDialog();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not revoke session.");
    }
  };
  return (
    <DialogShell title="Revoke Session" desc={session ? `${session.device} · ${session.browser} will be signed out immediately.` : "This device will be signed out."} onClose={closeDialog}>
      <div className="space-y-4">
        <Field label="Password (if asked to reauthenticate)" error={error}>
          <Input type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} /></Field>
        <div className="flex gap-2"><Btn className="flex-1" onClick={closeDialog}>Cancel</Btn>
        <Btn variant="danger" className="flex-1" onClick={confirm}>Revoke Session</Btn></div>
      </div>
    </DialogShell>
  );
}
