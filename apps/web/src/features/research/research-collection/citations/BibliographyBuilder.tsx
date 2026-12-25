"use client";
import { useResearchStore } from "../../store/research-ui.store";
export function BibliographyBuilder() {
  const papers = useResearchStore((s) => s.papers);
  const citationPaperIds = useResearchStore((s) => s.citationPaperIds);
  const toggleCitationPaper = useResearchStore((s) => s.toggleCitationPaper);
  return (
    <fieldset>
      <legend className="text-xs font-semibold uppercase tracking-wide text-muted">Papers in bibliography</legend>
      <ul className="mt-2 divide-y divide-border rounded-2xl border border-border bg-surface">
        {papers.filter((p) => !p.archived).map((paper) => (
          <li key={paper.id}>
            <label className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-surface-subtle/60">
              <input type="checkbox" checked={citationPaperIds.includes(paper.id)}
                onChange={() => toggleCitationPaper(paper.id)} className="h-4 w-4 shrink-0 accent-primary-filled" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{paper.title}</span>
                <span className="block text-xs text-muted">{paper.authors[0]} et al. · {paper.year} · {paper.venue}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
