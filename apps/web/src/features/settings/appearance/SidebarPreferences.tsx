"use client";
import { SettingsCard } from "../components/SettingsCard";
import { SettingsToggleRow } from "../components/SettingsToggleRow";
import { useUserPreferences } from "../hooks/useUserPreferences";
export function SidebarPreferences() {
  const { appearance, patch } = useUserPreferences();
  return (
    <SettingsCard title="Sidebar & Motion">
      <p className="mb-2 text-sm font-medium text-ink">Sidebar behavior</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Sidebar behavior">
        {([["expanded", "Expanded"], ["collapsed", "Collapsed"], ["remember", "Remember last state"]] as const).map(([v, label]) => (
          <button key={v} aria-pressed={appearance.sidebar === v} onClick={() => patch("appearance", { sidebar: v })}
            className={`rounded-[10px] border px-4 py-2 text-sm font-semibold ${appearance.sidebar === v ? "border-primary bg-pill text-primary-strong" : "border-border text-ink hover:bg-surface-subtle"}`}>{label}</button>
        ))}
      </div>
      <div className="mt-2 divide-y divide-border">
        <SettingsToggleRow label="Reduce interface animations" desc="Minimise transitions and motion effects."
          checked={appearance.reduceMotion} onChange={(v) => patch("appearance", { reduceMotion: v })} />
      </div>
    </SettingsCard>
  );
}
