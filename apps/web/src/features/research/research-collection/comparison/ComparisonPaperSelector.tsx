"use client";
import { useResearchStore } from "../../store/research-ui.store";
export function ComparisonPaperSelector() {
  const papers = useResearchStore((s) => s.papers);
  const compareIds = useResearchStore((s) => s.compareIds);
  const toggleCompare = useResearchStore((s) => s.toggleCompare);
  return (
    <fieldset>
      <legend className="text-xs font-semibold uppercase tracking-wide text-muted">
        Choose 2–3 papers ({compareIds.length} selected)
      </legend>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {papers.filter((p) => !p.archived).map((paper) => {
          const active = compareIds.includes(paper.id);
          return (
            <button key={paper.id} type="button" aria-pressed={active} onClick={() => toggleCompare(paper.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${active
                ? "bg-primary-filled text-white" : "bg-surface-subtle text-muted hover:text-ink"}`}>
              {paper.title.length > 42 ? `${paper.title.slice(0, 42)}…` : paper.title}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
