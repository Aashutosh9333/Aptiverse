"use client";
import { Eye, MoreHorizontal, Pencil } from "lucide-react";
import { Btn, StatusBadge } from "../components/studio-ui";
import { CurriculumTree } from "../curriculum-tree/CurriculumTree";
import { CurriculumTreeToolbar } from "../curriculum-tree/CurriculumTreeToolbar";
import { useLearningPaths } from "../hooks/useLearningPaths";
import { PublishingReadiness } from "../publishing/PublishingReadiness";
import { useCurriculumStore, type PanelTab } from "../store/curriculum-ui.store";
import { CurriculumVersionHistory } from "../versions/CurriculumVersionHistory";
import { CurriculumQualityChecks } from "../publishing/CurriculumQualityChecks";
export function SelectedLearningPathPanel() {
  const { selected } = useLearningPaths();
  const s = useCurriculumStore();
  if (!selected) return null;
  const tabs: { id: PanelTab; label: string }[] = [
    { id: "structure", label: "Structure" }, { id: "details", label: "Details" },
    { id: "quality", label: "Quality Checks" }, { id: "versions", label: "Versions" },
  ];
  return (
    <aside className="rounded-2xl border border-border bg-surface p-5" aria-label="Selected learning path">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-ink">{selected.title}</h2>
        <div className="flex shrink-0 gap-1.5">
          <Btn onClick={() => s.set({ drawer: "edit-path" })}><Pencil size={14} /> Edit Details</Btn>
          <Btn onClick={() => s.set({ dialog: "preview" })}><Eye size={14} /> Preview</Btn>
          <button aria-label="More actions" onClick={() => s.set({ drawer: "details" })} className="rounded-lg border border-border p-2 text-muted hover:bg-surface-subtle"><MoreHorizontal size={16} /></button>
        </div>
      </div>
      <p className="mt-1 text-xs text-muted">ID: {selected.id} · {selected.category} · {selected.difficulty}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <StatusBadge status={selected.status} version={selected.version} />
        {selected.draftVersion && <span className="rounded-full bg-pill px-2 py-0.5 text-xs font-semibold text-primary-strong">Draft revision: {selected.draftVersion} (Unpublished changes)</span>}
      </div>
      <p className="mt-3 text-sm text-muted">{selected.courses} courses · {selected.modules} modules · {selected.lessons} lessons · {selected.exercises} exercises · {selected.hours} hrs</p>
      <div className="mt-4 flex gap-1 border-b border-border">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => s.set({ panelTab: t.id })}
            className={`border-b-2 px-3 py-2 text-sm font-semibold ${s.panelTab === t.id ? "border-primary text-primary-strong" : "border-transparent text-muted hover:text-ink"}`}>{t.label}</button>
        ))}
      </div>
      {s.panelTab === "structure" && <><CurriculumTreeToolbar /><CurriculumTree /></>}
      {s.panelTab === "details" && (
        <div className="space-y-3 py-4 text-sm">
          <p className="text-ink">{selected.description}</p>
          <p className="font-semibold text-ink">Learning objectives</p>
          <ul className="list-disc space-y-1 pl-5 text-muted">{selected.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
          <p className="text-muted">Author: {selected.author} · Updated {selected.updated}</p>
        </div>
      )}
      {s.panelTab === "quality" && <div className="py-4"><CurriculumQualityChecks /></div>}
      {s.panelTab === "versions" && <div className="py-4"><CurriculumVersionHistory /></div>}
      <PublishingReadiness />
    </aside>
  );
}
