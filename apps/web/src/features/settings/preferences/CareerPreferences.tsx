"use client";
import { useEffect, useState } from "react";
import { Btn, Field, Input, SettingsCard } from "../components/SettingsCard";
import { SettingsSection } from "../components/SettingsSection";
import { useUserPreferences } from "../hooks/useUserPreferences";
import { useSettingsStore } from "../store/settings-ui.store";
import { careerSchema } from "../validation/preferences.schema";
import { CareerDiscoverySettings } from "./CareerDiscoverySettings";
export function CareerPreferences() {
  const { career, patch } = useUserPreferences();
  const setToast = useSettingsStore((s) => s.setToast);
  const [roles, setRoles] = useState(career.roles);
  const [locations, setLocations] = useState(career.locations);
  useEffect(() => { setRoles(career.roles); setLocations(career.locations); },
    [career.roles, career.locations]);
  const [error, setError] = useState("");
  const save = () => {
    const parsed = careerSchema.safeParse({ roles, locations });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setError(""); patch("career", parsed.data); setToast("Career preferences saved.");
  };
  return (
    <SettingsSection title="Career Preferences" desc="Used for job recommendations. Private until you apply.">
      <SettingsCard title="Target Roles & Locations">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Target roles"><Input value={roles} onChange={(e) => setRoles(e.target.value)} /></Field>
          <Field label="Preferred locations"><Input value={locations} onChange={(e) => setLocations(e.target.value)} /></Field>
        </div>
        {error ? <p className="mt-2 text-xs text-error-strong">{error}</p> : null}
        <Btn variant="soft" className="mt-4" onClick={save}>Save Preferences</Btn>
      </SettingsCard>
      <CareerDiscoverySettings />
    </SettingsSection>
  );
}
