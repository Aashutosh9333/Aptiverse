"use client";
import { BookmarkPlus, Check } from "lucide-react";
import { PaperMetadata } from "../../shared/components/PaperMetadata";
import { PaperTypeIcon } from "../../shared/components/PaperTypeIcon";
import { Btn } from "../../shared/components/research-ui";
import { ResearchTag } from "../../shared/components/ResearchTag";
import { SourceLink } from "../../shared/components/SourceLink";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchPaper } from "../../types/research.types";
import { formatCount } from "../../utils/formatPaperMetadata";
export function DiscoveryPaperCard({ paper, saved }: { paper: ResearchPaper; saved: boolean }) {
  const addPaper = useResearchStore((s) => s.addPaper);
  const selectPaper = useResearchStore((s) => s.selectPaper);
  const setTab = useResearchStore((s) => s.setTab);
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start gap-3">
        <PaperTypeIcon type={paper.type} className="mt-1 h-5 w-5" />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[17px] font-bold leading-snug text-ink">{paper.title}</h3>
          <PaperMetadata paper={paper} className="mt-1" />
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{paper.abstract}</p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {paper.tags.map((t) => <ResearchTag key={t} tag={t} />)}
            <span className="ml-2 text-xs text-muted">Cited by ~{formatCount(paper.citedBy)} · via {paper.provider}</span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {saved ? (
              <Btn variant="soft" onClick={() => { selectPaper(paper.id); setTab("library"); }}>
                <Check aria-hidden className="h-4 w-4" />In your library — open</Btn>
            ) : (
              <Btn variant="primary" onClick={() => addPaper({ ...paper, source: "library" })}>
                <BookmarkPlus aria-hidden className="h-4 w-4" />Save to library</Btn>
            )}
            <SourceLink identifier={paper.identifier} className="text-sm" />
          </div>
        </div>
      </div>
    </article>
  );
}
