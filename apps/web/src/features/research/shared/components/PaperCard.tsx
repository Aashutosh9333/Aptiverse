"use client";
import { MessageSquareText } from "lucide-react";
import type { ResearchPaper } from "../../types/research.types";
import { FavoriteButton } from "./FavoriteButton";
import { PaperMetadata } from "./PaperMetadata";
import { PaperTypeIcon } from "./PaperTypeIcon";
import { ReadingProgress } from "./ReadingProgress";
import { ReadingStatusBadge } from "./ReadingStatusBadge";
import { ResearchTag } from "./ResearchTag";
export function PaperCard({ paper, selected, onSelect, onToggleFavorite }: {
  paper: ResearchPaper; selected: boolean; onSelect: () => void; onToggleFavorite: () => void;
}) {
  return (
    <article onClick={onSelect}
      className={`cursor-pointer rounded-2xl border bg-surface p-4 transition hover:border-primary ${selected ? "border-primary ring-1 ring-primary" : "border-border"}`}>
      <div className="flex items-start gap-2">
        <PaperTypeIcon type={paper.type} />
        <h3 className="min-w-0 flex-1 font-display text-[15px] font-bold leading-snug text-ink">{paper.title}</h3>
        <FavoriteButton favorite={paper.favorite} onToggle={onToggleFavorite} title={paper.title} />
      </div>
      <PaperMetadata paper={paper} className="mt-1.5" />
      <div className="mt-3 flex flex-wrap gap-1.5">{paper.tags.map((t) => <ResearchTag key={t} tag={t} />)}</div>
      <div className="mt-3 flex items-center gap-2">
        <ReadingStatusBadge status={paper.status} progress={paper.progress} />
        {paper.status === "reading" ? <ReadingProgress progress={paper.progress} /> : null}
        <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted">
          <MessageSquareText aria-hidden className="h-3.5 w-3.5" />{paper.annotations}
        </span>
      </div>
    </article>
  );
}
