"use client";
import { Btn } from "../components/SettingsCard";
import { SettingsSection } from "../components/SettingsSection";
import { useUserPreferences } from "../hooks/useUserPreferences";
import { useSettingsStore } from "../store/settings-ui.store";
import { EditorPreferences } from "./EditorPreferences";
import { InterfaceDensitySelector } from "./InterfaceDensitySelector";
import { SidebarPreferences } from "./SidebarPreferences";
import { ThemeSelector } from "./ThemeSelector";
export function AppearanceSettings() {
  const { appearance, editor, resetAppearance } = useUserPreferences();
  const setToast = useSettingsStore((s) => s.setToast);
  const copyConfig = async () => {
    await navigator.clipboard?.writeText(JSON.stringify({ appearance, editor }, null, 2)).catch(() => undefined);
    setToast("Appearance configuration copied.");
  };
  return (
    <SettingsSection title="Appearance" desc="Personalize your Aptiverse workspace.">
      <ThemeSelector />
      <InterfaceDensitySelector />
      <SidebarPreferences />
      <EditorPreferences />
      <div className="flex flex-wrap gap-2">
        <Btn onClick={resetAppearance}>Reset defaults</Btn>
        <Btn onClick={copyConfig}>Copy configuration</Btn>
      </div>
    </SettingsSection>
  );
}
