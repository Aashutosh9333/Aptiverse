"use client";
import { Download, LayoutGrid, List, RefreshCw } from "lucide-react";
import { useLearningPaths } from "../hooks/useLearningPaths";
import { exportPathsMetadata } from "../services/learningPaths.api";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { CurriculumFilters } from "./CurriculumFilters";
export function CurriculumToolbar() {
  const s = useCurriculumStore();
  const { visible } = useLearningPaths();
  return (
    <div className="mt-4 space-y-2">
      <CurriculumFilters />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <select aria-label="Sort" value={s.sort} onChange={(e) => s.set({ sort: e.target.value })}
          className="rounded-lg border border-border bg-surface px-2 py-2 text-sm text-ink">
          {["Recently Updated", "Title A–Z", "Most Lessons"].map((o) => <option key={o}>{o}</option>)}
        </select>
        <div className="flex overflow-hidden rounded-lg border border-border">
          <button aria-label="List view" onClick={() => s.set({ view: "list" })} className={`p-2 ${s.view === "list" ? "bg-pill text-primary-strong" : "bg-surface text-muted"}`}><List size={16} /></button>
          <button aria-label="Grid view" onClick={() => s.set({ view: "grid" })} className={`p-2 ${s.view === "grid" ? "bg-pill text-primary-strong" : "bg-surface text-muted"}`}><LayoutGrid size={16} /></button>
        </div>
        <button aria-label="Refresh" onClick={() => s.notify("Curriculum list is live from the server.")} className="rounded-lg border border-border bg-surface p-2 text-muted hover:bg-surface-subtle"><RefreshCw size={16} /></button>
        <button onClick={() => { exportPathsMetadata(visible); s.notify("Metadata CSV downloaded."); }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle">
          <Download size={15} /> Export Metadata
        </button>
      </div>
    </div>
  );
}
