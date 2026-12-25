"use client";
import { useState } from "react";
import { Badge, Btn, Field, Input, SettingsCard } from "../components/SettingsCard";
import { SettingsDangerZone } from "../components/SettingsDangerZone";
import { SettingsSection } from "../components/SettingsSection";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
export function AccountManagement() {
  const requireReauth = useSettingsStore((s) => s.requireReauth);
  const summary = useSettingsStore((s) => s.summary);
  const refresh = useSettingsStore((s) => s.refresh);
  const setToast = useSettingsStore((s) => s.setToast);
  const requestSection = useSettingsStore((s) => s.requestSection);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const act = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try { await fn(); await refresh().catch(() => {}); setToast(ok); setPassword(""); }
    catch (e) { setToast(e instanceof Error ? e.message : "Action failed."); }
    finally { setBusy(false); }
  };
  const state = summary.lifecycleState;
  return (
    <SettingsSection title="Account Management" desc="Account status, deactivation and deletion.">
      <SettingsCard title="Account Status">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            {state === "active" ? "Your account is active."
              : state === "deactivated" ? "Your account is deactivated. Your profile is hidden; sign in and reactivate to restore it."
              : state === "deletion_pending" ? `Deletion is scheduled${summary.deletionScheduledAt ? ` for ${new Date(summary.deletionScheduledAt).toLocaleDateString()}` : ""}. You can cancel before then.`
              : "This account has been deleted."}
          </p>
          <Badge tone={state === "active" ? "cyan" : "warning"}>{state.replace("_", " ")}</Badge>
        </div>
        {state === "deactivated" ? (
          <Btn variant="primary" className="mt-4" disabled={busy}
            onClick={() => act(() => settingsApi.reactivate(), "Account reactivated.")}>Reactivate Account</Btn>
        ) : null}
        {state === "deletion_pending" ? (
          <Btn variant="primary" className="mt-4" disabled={busy}
            onClick={() => act(() => settingsApi.cancelDeletion(), "Deletion cancelled.")}>Cancel Deletion</Btn>
        ) : null}
      </SettingsCard>
      <SettingsCard title="Before You Go" desc="Export your data first so you keep your notes and evidence records.">
        <Btn onClick={() => requestSection("data")}>Go to Data &amp; Export</Btn>
      </SettingsCard>
      {state === "active" ? (
        <SettingsCard title="Deactivate Account" desc="Hide your profile and sign out everywhere. Nothing is deleted; reactivate any time by signing in.">
          <Field label="Password (if asked to reauthenticate)">
            <Input type="password" autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)} /></Field>
          <Btn className="mt-4" disabled={busy}
            onClick={() => act(async () => {
              const r = await settingsApi.deactivate(password || undefined);
              window.location.href = "/login";
              return r;
            }, "Account deactivated.")}>Deactivate</Btn>
        </SettingsCard>
      ) : null}
      {state !== "deletion_pending" && state !== "deleted" ? (
        <SettingsDangerZone title="Delete Account" desc="Permanently delete your account and personal data after a grace period. Requires recent authentication.">
          <Btn variant="danger" onClick={() => requireReauth("deletion")}>Delete My Account</Btn>
        </SettingsDangerZone>
      ) : null}
    </SettingsSection>
  );
}
