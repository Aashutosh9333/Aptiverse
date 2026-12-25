"use client";
import { useResearchCitations } from "../../hooks/useResearchCitations";
export function CitationPreview() {
  const { bibliography, selected, style } = useResearchCitations();
  if (!selected.length)
    return <p className="rounded-xl bg-surface-subtle p-4 text-sm text-muted">Select at least one paper to preview its {style} citation.</p>;
  return (
    <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-code-surface p-4 font-mono text-xs leading-relaxed text-surface">{bibliography}</pre>
  );
}
