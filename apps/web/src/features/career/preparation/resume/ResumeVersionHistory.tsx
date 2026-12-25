"use client";
import { btn, btnPrimary, Drawer } from "../components/career-ui";
import { useResumeStore } from "../store/resume-editor.store";
import { usePrep } from "../store/preparation-ui.store";
import { useCareerMutations, useResumeVersions } from "../hooks/useCareer";
import { fmtDate } from "../services/career.adapters";

export function ResumeVersionHistory() {
  const { versions: demoVersions, restore: demoRestore, saveVersion: demoSave } =
    useResumeStore();
  const set = usePrep((s) => s.set);
  const { live } = useCareerMutations();
  const { versions, save, restore } = useResumeVersions(live);
  return (
    <Drawer title="Resume Version History" onClose={() => set({ overlay: null })}>
      <button
        className={btnPrimary} disabled={live && save.isPending}
        onClick={() => (live ? save.mutate() : demoSave())}
      >
        {live && save.isPending ? "Saving…" : "Save Current as New Version"}
      </button>
      <div className="mt-3 space-y-2">
        {live && versions.isLoading && (
          <p className="text-sm text-muted">Loading versions…</p>
        )}
        {live && versions.error && (
          <p className="text-sm text-error-strong">
            Could not load versions.{" "}
            <button className="font-medium text-primary" onClick={() => void versions.refetch()}>
              Retry
            </button>
          </p>
        )}
        {live && versions.data?.length === 0 && (
          <p className="text-sm text-muted">No saved versions yet.</p>
        )}
        {live
          ? (versions.data ?? []).map((v, i) => (
              <div key={v.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
                <span>
                  <b className="text-ink">{v.label || `Version ${v.versionNumber ?? i + 1}`}</b>
                  <span className="block text-xs text-muted">
                    {v.createdAt ? fmtDate(v.createdAt) : ""}
                    {v.revision !== undefined ? ` · revision ${v.revision}` : ""}
                  </span>
                </span>
                <button
                  className={btn} disabled={restore.isPending}
                  onClick={() => restore.mutate(v.id)}
                >
                  Restore
                </button>
              </div>
            ))
          : demoVersions.map((v, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
                <span>
                  <b className="text-ink">{v.label}</b>
                  <span className="block text-xs text-muted">{v.at}</span>
                </span>
                <button
                  className={btn}
                  onClick={() => { demoRestore(i); set({ toast: `Restored ${v.label} (demo)` }); }}
                >
                  Restore
                </button>
              </div>
            ))}
      </div>
    </Drawer>
  );
}
