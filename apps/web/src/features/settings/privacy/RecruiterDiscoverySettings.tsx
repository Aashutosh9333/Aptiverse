"use client";
import { SettingsCard } from "../components/SettingsCard";
import { SettingsToggleRow } from "../components/SettingsToggleRow";
import { useUserPreferences } from "../hooks/useUserPreferences";
export function RecruiterDiscoverySettings() {
  const { career, patch } = useUserPreferences();
  return (
    <SettingsCard title="Recruiter Discovery" desc="Verified employers can discover evidence-backed profiles. No paid ranking, ever.">
      <SettingsToggleRow label="Appear in recruiter discovery" checked={career.recruiterDiscovery}
        onChange={(v) => patch("career", { recruiterDiscovery: v })} />
    </SettingsCard>
  );
}
