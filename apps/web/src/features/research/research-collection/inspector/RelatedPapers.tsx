"use client";
import { usePaperInspector } from "../../hooks/usePaperInspector";
import { PaperMetadata } from "../../shared/components/PaperMetadata";
import { useResearchStore } from "../../store/research-ui.store";
export function RelatedPapers() {
  const { related } = usePaperInspector();
  const selectPaper = useResearchStore((s) => s.selectPaper);
  if (!related.length) return null;
  return (
    <section>
      <h3 className="font-display text-[15px] font-bold text-ink">Related papers</h3>
      <ul className="mt-2 space-y-1">
        {related.map((paper) => (
          <li key={paper.id}>
            <button type="button" onClick={() => selectPaper(paper.id)}
              className="block w-full rounded-lg px-2 py-1.5 text-left hover:bg-surface-subtle">
              <span className="block text-sm font-semibold leading-snug text-ink">{paper.title}</span>
              <PaperMetadata paper={paper} className="text-xs" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
