"use client";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
export function useDataExports() {
  const exportsList = useSettingsStore((s) => s.exports);
  const requestExport = useSettingsStore((s) => s.requestExport);
  const download = (id: string) => {
    window.location.href = settingsApi.exportDownloadUrl(id);
  };
  return { exportsList, requestExport, download };
}
