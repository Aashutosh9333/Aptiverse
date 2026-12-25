"use client";
import Link from "next/link";
import { BookOpen, Download, ExternalLink, FolderPlus, Quote, Share2 } from "lucide-react";
import { Btn } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchPaper } from "../../types/research.types";
export function PaperActions({ paper }: { paper: ResearchPaper }) {
  const setDialog = useResearchStore((s) => s.setDialog);
  const toggleCitationPaper = useResearchStore((s) => s.toggleCitationPaper);
  const citationPaperIds = useResearchStore((s) => s.citationPaperIds);
  const showToast = useResearchStore((s) => s.showToast);
  const actionCls = "flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs font-medium text-ink hover:bg-surface-subtle";
  return (
    <div className="space-y-2.5">
      <Link href={`/research/${paper.id}`}
        className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">
        <BookOpen aria-hidden className="h-4 w-4" />Open Paper Notebook
      </Link>
      <a href={paper.identifier.url} target="_blank" rel="noreferrer"
        className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-subtle">
        <ExternalLink aria-hidden className="h-4 w-4" />View Original Source
      </a>
      <div className="grid grid-cols-4 border-y border-border py-1.5">
        <button type="button" className={actionCls} onClick={() => {
          if (!citationPaperIds.includes(paper.id)) toggleCitationPaper(paper.id);
          setDialog("citation-export", paper.id);
        }}><Quote aria-hidden className="h-4 w-4" />Cite</button>
        <button type="button" className={actionCls} onClick={() => setDialog("add-to-collection", paper.id)}>
          <FolderPlus aria-hidden className="h-4 w-4" />Collect</button>
        <button type="button" className={actionCls} onClick={() => setDialog("share", paper.id)}>
          <Share2 aria-hidden className="h-4 w-4" />Share</button>
        <button type="button" className={actionCls} disabled={!paper.pdfAvailable}
          onClick={() => showToast("PDF opens at the original source — Aptiverse does not redistribute publisher PDFs.")}>
          <Download aria-hidden className="h-4 w-4" />PDF</button>
      </div>
      {!paper.pdfAvailable ? <p className="text-xs text-muted">No open-access PDF recorded for this paper.</p> : null}
      <Btn variant="ghost" className="w-full" onClick={() => setDialog("archive", paper.id)}>
        {paper.archived ? "Restore from archive" : "Archive paper"}
      </Btn>
    </div>
  );
}
