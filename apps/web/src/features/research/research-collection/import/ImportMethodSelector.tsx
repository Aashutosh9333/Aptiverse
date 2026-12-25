"use client";
import { FileUp, Hash, Link2, PenLine, ScrollText, SquareCode } from "lucide-react";
import { useImportStore } from "../../store/research-import.store";
import type { ImportMethod } from "../../types/research.types";
const methods: Array<{ id: ImportMethod; label: string; hint: string; Icon: typeof FileUp }> = [
  { id: "pdf", label: "Upload PDF", hint: "Extract metadata from a paper PDF", Icon: FileUp },
  { id: "doi", label: "DOI", hint: "Resolve a Digital Object Identifier", Icon: Hash },
  { id: "arxiv", label: "arXiv ID", hint: "Import a preprint by arXiv identifier", Icon: ScrollText },
  { id: "url", label: "URL", hint: "Import from a publisher or repository page", Icon: Link2 },
  { id: "bibtex", label: "BibTeX", hint: "Paste a BibTeX entry", Icon: SquareCode },
  { id: "ris", label: "RIS", hint: "Paste an RIS record", Icon: SquareCode },
  { id: "manual", label: "Manual entry", hint: "Type the bibliographic details yourself", Icon: PenLine },
];
export function ImportMethodSelector() {
  const setMethod = useImportStore((s) => s.setMethod);
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {methods.map(({ id, label, hint, Icon }) => (
        <button key={id} type="button" onClick={() => setMethod(id)}
          className="flex items-start gap-3 rounded-2xl border border-border p-4 text-left transition hover:border-primary hover:bg-pill/40">
          <Icon aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <span>
            <span className="block font-display font-bold text-ink">{label}</span>
            <span className="mt-0.5 block text-xs text-muted">{hint}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
