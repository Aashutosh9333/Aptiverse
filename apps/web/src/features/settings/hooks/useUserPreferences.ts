"use client";
import { useSettingsStore } from "../store/settings-ui.store";
export function useUserPreferences() {
  const appearance = useSettingsStore((s) => s.appearance);
  const editor = useSettingsStore((s) => s.editor);
  const language = useSettingsStore((s) => s.language);
  const accessibility = useSettingsStore((s) => s.accessibility);
  const learning = useSettingsStore((s) => s.learning);
  const career = useSettingsStore((s) => s.career);
  const patch = useSettingsStore((s) => s.patch);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const resetAppearance = useSettingsStore((s) => s.resetAppearance);
  return { appearance, editor, language, accessibility, learning, career, patch, setTheme, resetAppearance };
}
