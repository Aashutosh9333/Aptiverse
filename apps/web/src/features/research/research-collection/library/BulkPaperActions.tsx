"use client";
import { Archive, Download, FolderPlus, X } from "lucide-react";
import { Btn } from "../../shared/components/research-ui";
import { downloadText } from "../../shared/utils/shared.utils";
import { useSelectionStore } from "../../store/research-selection.store";
import { useResearchStore } from "../../store/research-ui.store";
import { buildBibliography } from "../../utils/formatCitation";
export function BulkPaperActions() {
  const selectedIds = useSelectionStore((s) => s.selectedIds);
  const clear = useSelectionStore((s) => s.clear);
  const papers = useResearchStore((s) => s.papers);
  const archivePaper = useResearchStore((s) => s.archivePaper);
  const setDialog = useResearchStore((s) => s.setDialog);
  const showToast = useResearchStore((s) => s.showToast);
  if (!selectedIds.length) return null;
  const selected = papers.filter((p) => selectedIds.includes(p.id));
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-pill px-4 py-2.5" role="toolbar" aria-label="Bulk paper actions">
      <span className="text-sm font-semibold text-primary-strong">{selectedIds.length} selected</span>
      <Btn onClick={() => setDialog("add-to-collection", selectedIds[0])}><FolderPlus aria-hidden className="h-4 w-4" />Collect</Btn>
      <Btn onClick={() => { selectedIds.forEach((id) => archivePaper(id, true)); clear(); }}><Archive aria-hidden className="h-4 w-4" />Archive</Btn>
      <Btn onClick={() => { downloadText("aptiverse-citations.bib", buildBibliography(selected, "BibTeX")); showToast("BibTeX bibliography downloaded."); }}>
        <Download aria-hidden className="h-4 w-4" />Export citations</Btn>
      <button type="button" onClick={clear} aria-label="Clear selection" className="ml-auto rounded-lg p-1.5 text-primary-strong hover:bg-surface">
        <X aria-hidden className="h-4 w-4" /></button>
    </div>
  );
}
