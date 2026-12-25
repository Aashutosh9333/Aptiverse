"use client";
import { Download } from "lucide-react";
import { Btn, Card } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import { BibliographyBuilder } from "./BibliographyBuilder";
import { CitationPreview } from "./CitationPreview";
import { CitationStyleSelector } from "./CitationStyleSelector";
export function CitationManager() {
  const setDialog = useResearchStore((s) => s.setDialog);
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <BibliographyBuilder />
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-ink">Bibliography preview</h3>
          <CitationStyleSelector />
        </div>
        <CitationPreview />
        <Btn variant="primary" onClick={() => setDialog("citation-export")}>
          <Download aria-hidden className="h-4 w-4" />Export bibliography
        </Btn>
        <p className="text-xs text-muted">APA, MLA, IEEE and BibTeX are formatted locally from canonical metadata. CSL-based styles arrive with the research backend.</p>
      </Card>
    </div>
  );
}
