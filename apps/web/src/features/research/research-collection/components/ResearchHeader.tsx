"use client";
import { useState } from "react";
import { ChevronDown, FolderPlus, Sparkles, Upload } from "lucide-react";
import { Btn, SampleBadge } from "../../shared/components/research-ui";
import { useImportStore } from "../../store/research-import.store";
import { useResearchStore } from "../../store/research-ui.store";
import type { ImportMethod } from "../../types/research.types";

const importOptions: Array<{ method: ImportMethod; label: string }> = [
  { method: "pdf", label: "Upload PDF" }, { method: "doi", label: "Import by DOI" },
  { method: "arxiv", label: "Import by arXiv ID" }, { method: "url", label: "Import from URL" },
  { method: "bibtex", label: "Import BibTeX" }, { method: "ris", label: "Import RIS" },
  { method: "manual", label: "Add manually" },
];
export function ResearchHeader() {
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const setAssistantOpen = useResearchStore((s) => s.setAssistantOpen);
  const setMethod = useImportStore((s) => s.setMethod);
  const resetImport = useImportStore((s) => s.reset);
  const [menu, setMenu] = useState(false);
  const openImport = (method?: ImportMethod) => {
    resetImport();
    if (method) setMethod(method);
    setMenu(false); setDrawer("import");
  };
  return (
    <header className="flex flex-wrap items-start gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Research Collection</h1>
          <SampleBadge />
        </div>
        <p className="mt-2 max-w-xl text-[15px] text-muted">
          Discover, organize and understand research that advances your engineering knowledge.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <Btn onClick={() => setAssistantOpen(true)}><Sparkles aria-hidden className="h-4 w-4 text-accent-purple" />AI Research Assistant</Btn>
        <Btn onClick={() => setDrawer("create-collection")}><FolderPlus aria-hidden className="h-4 w-4" />New Collection</Btn>
        <div className="relative">
          <Btn variant="primary" onClick={() => setMenu((v) => !v)} aria-haspopup="menu" aria-expanded={menu}>
            <Upload aria-hidden className="h-4 w-4" />Import Paper<ChevronDown aria-hidden className="h-4 w-4" />
          </Btn>
          {menu ? (
            <div role="menu" className="absolute right-0 z-40 mt-2 w-52 rounded-xl border border-border bg-surface p-1.5 shadow-xl">
              {importOptions.map((o) => (
                <button key={o.method} role="menuitem" onClick={() => openImport(o.method)}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-surface-subtle">{o.label}</button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
