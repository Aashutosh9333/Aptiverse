"use client";
import { Copy } from "lucide-react";
import { Btn } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchPaper } from "../../types/research.types";
import { formatCitation } from "../../utils/formatCitation";
export function PaperCitationPreview({ paper }: { paper: ResearchPaper }) {
  const style = useResearchStore((s) => s.citationStyle);
  const showToast = useResearchStore((s) => s.showToast);
  const citation = formatCitation(paper, style);
  return (
    <section>
      <h3 className="font-display text-[15px] font-bold text-ink">Citation preview · {style}</h3>
      <p className="mt-2 whitespace-pre-wrap rounded-xl bg-surface-subtle p-3 font-mono text-xs leading-relaxed text-ink">{citation}</p>
      <Btn variant="soft" className="mt-2" onClick={async () => {
        try { await navigator.clipboard.writeText(citation); showToast("Citation copied."); }
        catch { showToast("Copy failed — select the citation text manually."); }
      }}><Copy aria-hidden className="h-4 w-4" />Copy citation</Btn>
    </section>
  );
}
