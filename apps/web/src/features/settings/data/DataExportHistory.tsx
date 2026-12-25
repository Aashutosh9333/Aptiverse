"use client";
import { Badge, Btn, SettingsCard } from "../components/SettingsCard";
import { useDataExports } from "../hooks/useDataExports";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
export function DataExportHistory() {
  const { exportsList, download } = useDataExports();
  const loadExports = useSettingsStore((s) => s.loadExports);
  const setToast = useSettingsStore((s) => s.setToast);
  const tone = { pending: "warning", processing: "warning", ready: "cyan", failed: "muted", expired: "muted" } as const;
  const remove = async (id: string) => {
    try { await settingsApi.deleteExport(id); await loadExports(); setToast("Export deleted."); }
    catch (e) { setToast(e instanceof Error ? e.message : "Could not delete export."); }
  };
  return (
    <SettingsCard title="Export History">
      {exportsList.length === 0 ? <p className="text-sm text-muted">No exports requested yet.</p> : (
        <ul className="divide-y divide-border">
          {exportsList.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div><p className="text-sm font-medium text-ink">Requested {e.requestedAt} · {e.format.toUpperCase()}</p>
                <p className="text-xs text-muted">Size: {e.size}</p></div>
              <div className="flex items-center gap-2">
                <Badge tone={tone[e.status]}>{e.status}</Badge>
                {e.status === "ready" ? <Btn variant="soft" onClick={() => download(e.id)}>Download</Btn> : null}
                <Btn onClick={() => remove(e.id)}>Delete</Btn>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}
