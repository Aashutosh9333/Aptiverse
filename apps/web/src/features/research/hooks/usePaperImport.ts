"use client";
import { researchImportsApi } from "../services/researchImports.api";
import { useImportStore } from "../store/research-import.store";
import { useResearchStore } from "../store/research-ui.store";
import type { PaperDraft, ResearchPaper } from "../types/research.types";
import { slugify } from "../shared/utils/shared.utils";
import { detectDuplicatePaper } from "../utils/detectDuplicatePaper";

export function draftToPaper(draft: PaperDraft): ResearchPaper {
  return {
    id: `${slugify(draft.title)}-${Date.now().toString(36)}`, title: draft.title,
    authors: draft.authors.split(",").map((a) => a.trim()).filter(Boolean),
    year: draft.year, venue: draft.venue, type: "Imported Paper",
    identifier: { kind: draft.identifierLabel.startsWith("arXiv") ? "arXiv" : draft.identifierLabel.startsWith("doi") ? "DOI" : "URL",
      label: draft.identifierLabel || "Imported reference", url: draft.identifierUrl || "#" },
    field: draft.field, tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean),
    status: "unread", progress: 0, annotations: 0, favorite: false, archived: false,
    pdfAvailable: false, abstract: draft.abstract || "No abstract provided during import.",
    addedAt: new Date().toISOString().slice(0, 10), collectionIds: [], queuePriority: null,
    queueTarget: null, citedBy: 0, references: [], source: "library",
  };
}
export function usePaperImport() {
  const imp = useImportStore();
  const papers = useResearchStore((s) => s.papers);
  const addPaper = useResearchStore((s) => s.addPaper);
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const setDialog = useResearchStore((s) => s.setDialog);
  const runProcessing = (label: string, done: () => void) => {
    imp.setStep("processing"); imp.setError(null);
    const stages: Array<[number, string]> = [[20, "Uploading / fetching reference…"], [55, label], [85, "Extracting metadata (simulated)…"], [100, "Done"]];
    stages.forEach(([n, l], i) => setTimeout(() => { imp.setProgress(n, l); if (n === 100) setTimeout(done, 250); }, 350 * (i + 1)));
  };
  const confirmImport = () => {
    const dup = detectDuplicatePaper({ title: imp.draft.title, identifierLabel: imp.draft.identifierLabel }, papers);
    if (dup) { imp.setDuplicateId(dup.id); setDialog("duplicate"); return; }
    addPaper(draftToPaper(imp.draft)); imp.reset(); setDrawer(null);
  };
  return { ...imp, runProcessing, confirmImport, endpoint: researchImportsApi.endpoints.start };
}
