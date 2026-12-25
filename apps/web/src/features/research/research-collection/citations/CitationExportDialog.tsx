"use client";
import { Copy, Download } from "lucide-react";
import { useResearchCitations } from "../../hooks/useResearchCitations";
import { Btn, DialogShell } from "../../shared/components/research-ui";
import { downloadText } from "../../shared/utils/shared.utils";
import { useResearchStore } from "../../store/research-ui.store";
import { CitationPreview } from "./CitationPreview";
import { CitationStyleSelector } from "./CitationStyleSelector";
export function CitationExportDialog() {
  const { bibliography, selected, style } = useResearchCitations();
  const setDialog = useResearchStore((s) => s.setDialog);
  const showToast = useResearchStore((s) => s.showToast);
  const ext = style === "BibTeX" ? "bib" : "txt";
  return (
    <DialogShell title="Export citations" onClose={() => setDialog(null)}>
      <div className="space-y-4">
        <CitationStyleSelector />
        <CitationPreview />
        <p className="text-xs text-muted">
          {selected.length} paper{selected.length === 1 ? "" : "s"} · generated locally by the citation formatter.
          Verify against your institution&apos;s style guide before submission.
        </p>
        <div className="flex flex-wrap gap-2">
          <Btn variant="primary" disabled={!selected.length}
            onClick={() => { downloadText(`aptiverse-bibliography.${ext}`, bibliography); showToast(`Bibliography downloaded (.${ext}).`); }}>
            <Download aria-hidden className="h-4 w-4" />Download .{ext}</Btn>
          <Btn disabled={!selected.length} onClick={async () => {
            try { await navigator.clipboard.writeText(bibliography); showToast("Bibliography copied."); }
            catch { showToast("Copy failed — select the preview text manually."); }
          }}><Copy aria-hidden className="h-4 w-4" />Copy</Btn>
        </div>
      </div>
    </DialogShell>
  );
}
