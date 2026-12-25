"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, Input } from "../components/SettingsCard";
import { useConnectedAccounts } from "../hooks/useConnectedAccounts";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
export function DisconnectAccountDialog() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  const payload = useSettingsStore((s) => s.dialogPayload);
  const setToast = useSettingsStore((s) => s.setToast);
  const refresh = useSettingsStore((s) => s.refresh);
  const { connected } = useConnectedAccounts();
  const account = connected.find((c) => c.id === payload);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const confirm = async () => {
    if (!payload) return;
    try {
      await settingsApi.disconnect(payload, password || undefined);
      await refresh().catch(() => {});
      closeDialog(); setToast(`${account?.provider ?? "Account"} disconnected.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not disconnect.");
    }
  };
  return (
    <DialogShell title={`Disconnect ${account?.provider ?? "Account"}`}
      desc="You will no longer be able to sign in with this provider. Your last sign-in method cannot be removed." onClose={closeDialog}>
      <div className="space-y-4">
        <Field label="Password (if asked to reauthenticate)" error={error}>
          <Input type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} /></Field>
        <div className="flex gap-2"><Btn className="flex-1" onClick={closeDialog}>Cancel</Btn>
        <Btn variant="danger" className="flex-1" onClick={confirm}>Disconnect</Btn></div>
      </div>
    </DialogShell>
  );
}
