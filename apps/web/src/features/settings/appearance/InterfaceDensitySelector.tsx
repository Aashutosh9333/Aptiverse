"use client";
import { SettingsCard } from "../components/SettingsCard";
import { useUserPreferences } from "../hooks/useUserPreferences";
export function InterfaceDensitySelector() {
  const { appearance, patch } = useUserPreferences();
  return (
    <SettingsCard title="Interface Density" desc="Spacing used across lists, tables and cards.">
      <div className="flex gap-2" role="group" aria-label="Interface density">
        {(["comfortable", "compact"] as const).map((d) => (
          <button key={d} aria-pressed={appearance.density === d} onClick={() => patch("appearance", { density: d })}
            className={`flex-1 rounded-[10px] border px-4 py-2.5 text-sm font-semibold capitalize ${appearance.density === d ? "border-primary bg-pill text-primary-strong" : "border-border text-ink hover:bg-surface-subtle"}`}>{d}</button>
        ))}
      </div>
    </SettingsCard>
  );
}
