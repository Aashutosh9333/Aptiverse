"use client";
import Link from "next/link";
import { BookOpen, X } from "lucide-react";
import { PaperMetadata } from "../../shared/components/PaperMetadata";
import { ReadingProgress } from "../../shared/components/ReadingProgress";
import { ReadingStatusBadge } from "../../shared/components/ReadingStatusBadge";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchPaper } from "../../types/research.types";
import { ReadingPriority } from "./ReadingPriority";
export function ReadingQueueItem({ paper, index, total }: { paper: ResearchPaper; index: number; total: number }) {
  const setQueueTarget = useResearchStore((s) => s.setQueueTarget);
  const removeFromQueue = useResearchStore((s) => s.removeFromQueue);
  const selectPaper = useResearchStore((s) => s.selectPaper);
  const setTab = useResearchStore((s) => s.setTab);
  return (
    <article className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
      <ReadingPriority paperId={paper.id} priority={index + 1} isFirst={index === 0} isLast={index === total - 1} />
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => { selectPaper(paper.id); setTab("library"); }}
          className="text-left font-display text-[16px] font-bold leading-snug text-ink hover:text-primary">
          {paper.title}
        </button>
        <PaperMetadata paper={paper} className="mt-0.5" />
        <div className="mt-2 flex items-center gap-2">
          <ReadingStatusBadge status={paper.status} progress={paper.progress} />
          {paper.status === "reading" ? <ReadingProgress progress={paper.progress} /> : null}
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs text-muted">
        Finish by
        <input type="date" value={paper.queueTarget ?? ""} onChange={(e) => setQueueTarget(paper.id, e.target.value)}
          className="rounded-[10px] border border-border bg-surface px-2 py-1.5 text-sm text-ink outline-none focus:border-primary" />
      </label>
      <Link href={`/research/${paper.id}`}
        className="inline-flex items-center gap-1.5 rounded-[10px] bg-pill px-3 py-2 text-sm font-semibold text-primary-strong hover:opacity-90">
        <BookOpen aria-hidden className="h-4 w-4" />Read</Link>
      <button type="button" aria-label={`Remove ${paper.title} from queue`} onClick={() => removeFromQueue(paper.id)}
        className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><X aria-hidden className="h-4 w-4" /></button>
    </article>
  );
}
