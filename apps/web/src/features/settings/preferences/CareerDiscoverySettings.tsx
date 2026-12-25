"use client";
import { SettingsCard } from "../components/SettingsCard";
import { SettingsToggleRow } from "../components/SettingsToggleRow";
import { useUserPreferences } from "../hooks/useUserPreferences";
export function CareerDiscoverySettings() {
  const { career, patch } = useUserPreferences();
  const toggleMode = (mode: string) => patch("career", {
    workModes: career.workModes.includes(mode) ? career.workModes.filter((m) => m !== mode) : [...career.workModes, mode],
  });
  return (
    <SettingsCard title="Discovery">
      <div className="divide-y divide-border">
        <SettingsToggleRow label="Open to opportunities" desc="Show the badge on your public portfolio."
          checked={career.openToOpportunities} onChange={(v) => patch("career", { openToOpportunities: v })} />
        <SettingsToggleRow label="Recruiter discovery" desc="Allow verified employers to find your evidence-backed profile."
          checked={career.recruiterDiscovery} onChange={(v) => patch("career", { recruiterDiscovery: v })} />
        <SettingsToggleRow label="Show expected salary" desc="Only shared inside applications you submit."
          checked={career.salaryVisible} onChange={(v) => patch("career", { salaryVisible: v })} />
      </div>
      <p className="mb-2 mt-3 text-sm font-medium text-ink">Preferred work modes</p>
      <div className="flex flex-wrap gap-2">
        {["Remote", "Hybrid", "On-site"].map((m) => (
          <button key={m} aria-pressed={career.workModes.includes(m)} onClick={() => toggleMode(m)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${career.workModes.includes(m) ? "border-primary bg-pill text-primary-strong" : "border-border text-ink hover:bg-surface-subtle"}`}>{m}</button>
        ))}
      </div>
    </SettingsCard>
  );
}
