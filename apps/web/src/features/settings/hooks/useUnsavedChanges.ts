"use client";
import { useSettingsStore } from "../store/settings-ui.store";
export function useUnsavedChanges() {
  const dirty = useSettingsStore((s) => s.dirty);
  const setDirty = useSettingsStore((s) => s.setDirty);
  const requestSection = useSettingsStore((s) => s.requestSection);
  const confirmLeaveSection = useSettingsStore((s) => s.confirmLeaveSection);
  return { dirty, setDirty, requestSection, confirmLeaveSection };
}
