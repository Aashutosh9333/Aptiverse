"use client";
import { useState } from "react";
import Link from "next/link";
import { Archive, BookOpen, FolderPlus, GitCompareArrows, MessageSquareText, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { FavoriteButton } from "../../shared/components/FavoriteButton";
import { PaperTypeIcon } from "../../shared/components/PaperTypeIcon";
import { ReadingProgress } from "../../shared/components/ReadingProgress";
import { ReadingStatusBadge } from "../../shared/components/ReadingStatusBadge";
import { ResearchTag } from "../../shared/components/ResearchTag";
import { useSelectionStore } from "../../store/research-selection.store";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchPaper } from "../../types/research.types";
import { formatAuthors } from "../../utils/formatPaperMetadata";

export function PaperListItem({ paper }: { paper: ResearchPaper }) {
  const selectedPaperId = useResearchStore((s) => s.selectedPaperId);
  const selectPaper = useResearchStore((s) => s.selectPaper);
  const toggleFavorite = useResearchStore((s) => s.toggleFavorite);
  const setDialog = useResearchStore((s) => s.setDialog);
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const toggleCompare = useResearchStore((s) => s.toggleCompare);
  const compareIds = useResearchStore((s) => s.compareIds);
  const setView = useResearchStore((s) => s.setView);
  const selectedIds = useSelectionStore((s) => s.selectedIds);
  const toggleSelect = useSelectionStore((s) => s.toggle);
  const [menu, setMenu] = useState(false);
  const selected = selectedPaperId === paper.id;
  const menuItem = "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-surface-subtle";
  return (
    <article onClick={() => selectPaper(paper.id)}
      className={`relative cursor-pointer p-4 transition sm:p-5 ${selected ? "bg-pill/40 shadow-[inset_3px_0_0_var(--primary)]" : "hover:bg-surface-subtle/60"}`}>
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={selectedIds.includes(paper.id)}
          onClick={(e) => e.stopPropagation()} onChange={() => toggleSelect(paper.id)}
          aria-label={`Select ${paper.title}`} className="mt-1.5 h-4 w-4 shrink-0 accent-primary-filled" />
        <PaperTypeIcon type={paper.type} className="mt-1 h-5 w-5" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[17px] font-bold leading-snug text-ink">{paper.title}</h3>
            {paper.pdfAvailable ? (
              <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-muted">PDF Available</span>
            ) : null}
            {paper.archived ? (
              <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning-strong">Archived</span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted">
            {formatAuthors(paper.authors)} · {paper.year} · {paper.venue}
            {paper.identifier.kind === "arXiv" ? <> · {paper.identifier.label}</> : null}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {paper.tags.map((t) => <ResearchTag key={t} tag={t} />)}
            <span className="ml-2 inline-flex items-center gap-2">
              <ReadingStatusBadge status={paper.status} progress={paper.progress} />
              {paper.status === "reading" ? <ReadingProgress progress={paper.progress} /> : null}
            </span>
            <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted">
              <MessageSquareText aria-hidden className="h-3.5 w-3.5" />{paper.annotations}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center" onClick={(e) => e.stopPropagation()}>
          <FavoriteButton favorite={paper.favorite} onToggle={() => toggleFavorite(paper.id)} title={paper.title} />
          <div className="relative">
            <button type="button" aria-label={`Actions for ${paper.title}`} aria-expanded={menu}
              onClick={() => setMenu((v) => !v)} className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle">
              <MoreHorizontal aria-hidden className="h-4 w-4" /></button>
            {menu ? (
              <div role="menu" className="absolute right-0 z-40 mt-1 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-xl">
                <Link href={`/research/${paper.id}`} role="menuitem" className={menuItem}>
                  <BookOpen aria-hidden className="h-4 w-4" />Open Paper Notebook</Link>
                <button role="menuitem" className={menuItem} onClick={() => { selectPaper(paper.id); setMenu(false); setDrawer("edit-metadata"); }}>
                  <Pencil aria-hidden className="h-4 w-4" />Edit metadata</button>
                <button role="menuitem" className={menuItem} onClick={() => { setMenu(false); setDialog("add-to-collection", paper.id); }}>
                  <FolderPlus aria-hidden className="h-4 w-4" />Add to collection</button>
                <button role="menuitem" className={menuItem} onClick={() => { toggleCompare(paper.id); setMenu(false); setView("compare"); }}>
                  <GitCompareArrows aria-hidden className="h-4 w-4" />{compareIds.includes(paper.id) ? "Remove from compare" : "Compare paper"}</button>
                <button role="menuitem" className={menuItem} onClick={() => { setMenu(false); setDialog("archive", paper.id); }}>
                  <Archive aria-hidden className="h-4 w-4" />{paper.archived ? "Restore paper" : "Archive paper"}</button>
                <button role="menuitem" className={`${menuItem} text-error-strong`} onClick={() => { setMenu(false); setDialog("remove", paper.id); }}>
                  <Trash2 aria-hidden className="h-4 w-4" />Remove from library</button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
