"use client";
import { useState } from "react";
import { Btn, Field, Input, SettingsCard } from "../components/SettingsCard";
import { SettingsSection } from "../components/SettingsSection";
import { useActiveSessions } from "../hooks/useActiveSessions";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
import { SessionCard } from "./SessionCard";
export function SessionsAndDevices() {
  const { sessions } = useActiveSessions();
  const loadSessions = useSettingsStore((s) => s.loadSessions);
  const setToast = useSettingsStore((s) => s.setToast);
  const [password, setPassword] = useState("");
  const revokeOthers = async () => {
    try {
      await settingsApi.revokeOtherSessions(password || undefined);
      await loadSessions(); setPassword("");
      setToast("All other sessions revoked.");
    } catch (e) { setToast(e instanceof Error ? e.message : "Could not revoke sessions."); }
  };
  const signOut = async () => {
    await settingsApi.signOut().catch(() => {});
    window.location.href = "/login";
  };
  return (
    <SettingsSection title="Sessions & Devices" desc="Devices currently signed in. Revoking a session signs that device out immediately (server-side). Location is not collected.">
      {sessions.map((s) => <SessionCard key={s.id} session={s} />)}
      {sessions.length === 0 ? <p className="text-sm text-muted">No active sessions.</p> : null}
      <SettingsCard title="Session Controls">
        <Field label="Password (if asked to reauthenticate)">
          <Input type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} /></Field>
        <div className="mt-4 flex flex-wrap gap-2">
          <Btn onClick={revokeOthers} disabled={sessions.length <= 1}>Revoke All Other Sessions</Btn>
          <Btn onClick={signOut}>Sign Out This Device</Btn>
        </div>
      </SettingsCard>
    </SettingsSection>
  );
}
