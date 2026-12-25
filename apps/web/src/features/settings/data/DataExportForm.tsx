"use client";
import { useState } from "react";
import { Btn, Field, Input, Select, SettingsCard } from "../components/SettingsCard";
import { useDataExports } from "../hooks/useDataExports";
import { useSettingsStore } from "../store/settings-ui.store";
export function DataExportForm() {
  const { requestExport } = useDataExports();
  const setToast = useSettingsStore((s) => s.setToast);
  const [format, setFormat] = useState<"json" | "csv">("json");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const request = async () => {
    setBusy(true);
    try { await requestExport(format, password || undefined); setPassword(""); }
    catch (e) { setToast(e instanceof Error ? e.message : "Could not request export."); }
    finally { setBusy(false); }
  };
  return (
    <SettingsCard title="Export Your Data" desc="Profile, preferences, progress, goals, notes, projects, submissions, reviews, evidence, portfolio, applications, messages and security activity. Passwords, tokens and secrets are never included. Downloads expire and are owner-only.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Format">
          <Select value={format} onChange={(e) => setFormat(e.target.value as "json" | "csv")}>
            <option value="json">JSON</option><option value="csv">CSV</option>
          </Select></Field>
        <Field label="Password (if asked to reauthenticate)">
          <Input type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} /></Field>
      </div>
      <Btn variant="primary" className="mt-4" onClick={request} disabled={busy}>
        {busy ? "Preparing…" : "Request Export"}</Btn>
    </SettingsCard>
  );
}
