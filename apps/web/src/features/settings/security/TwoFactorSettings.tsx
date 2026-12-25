"use client";
import { useState } from "react";
import { Badge, Btn, Field, Input, SettingsCard } from "../components/SettingsCard";
import { useAuthenticationMethods } from "../hooks/useAuthenticationMethods";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
export function TwoFactorSettings() {
  const { security } = useAuthenticationMethods();
  const requireReauth = useSettingsStore((s) => s.requireReauth);
  const refresh = useSettingsStore((s) => s.refresh);
  const setToast = useSettingsStore((s) => s.setToast);
  const [disabling, setDisabling] = useState(false);
  const [password, setPassword] = useState("");
  const disable = async () => {
    try {
      await settingsApi.disableTwoFactor(password);
      await refresh().catch(() => {});
      setDisabling(false); setPassword("");
      setToast("Two-factor authentication disabled.");
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Could not disable two-factor.");
    }
  };
  return (
    <SettingsCard title="Two-Factor Authentication" desc="Require a code from your authenticator app when signing in."
      action={<Badge tone={security.twoFactor ? "cyan" : "pill"}>{security.twoFactor ? "Enabled" : "Not enabled"}</Badge>}>
      {security.twoFactor ? (
        disabling ? (
          <div className="space-y-3">
            <Field label="Confirm your password to disable">
              <Input type="password" autoComplete="current-password" value={password}
                onChange={(e) => setPassword(e.target.value)} /></Field>
            <div className="flex gap-2">
              <Btn onClick={() => setDisabling(false)}>Cancel</Btn>
              <Btn variant="danger" onClick={disable} disabled={!password}>Disable 2FA</Btn>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => requireReauth("recovery")}>Recovery Codes</Btn>
            <Btn onClick={() => setDisabling(true)}>Disable 2FA</Btn>
          </div>
        )
      ) : (
        <Btn variant="primary" onClick={() => requireReauth("twoFactor")}>Enable Two-Factor Authentication</Btn>
      )}
    </SettingsCard>
  );
}
