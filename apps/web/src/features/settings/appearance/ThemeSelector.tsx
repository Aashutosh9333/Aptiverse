"use client";
import { SettingsCard } from "../components/SettingsCard";
import { useUserPreferences } from "../hooks/useUserPreferences";
import { ThemePreviewCard } from "./ThemePreviewCard";
import type { ThemeChoice } from "../types/preferences.types";
export function ThemeSelector() {
  const { appearance, setTheme } = useUserPreferences();
  return (
    <SettingsCard title="Interface Theme" desc="Synchronized with the global Aptiverse theme across all screens.">
      <div className="flex flex-col gap-3 sm:flex-row">
        {(["light", "dark", "system"] as ThemeChoice[]).map((c) => (
          <ThemePreviewCard key={c} choice={c} active={appearance.theme === c} onSelect={() => setTheme(c)} />
        ))}
      </div>
    </SettingsCard>
  );
}
