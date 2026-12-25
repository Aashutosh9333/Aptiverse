"use client";
import { CheckCircle2 } from "lucide-react";
import { useReadingProgress } from "../../hooks/useReadingProgress";
import { Btn } from "../../shared/components/research-ui";
import { ReadingProgress } from "../../shared/components/ReadingProgress";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchPaper } from "../../types/research.types";
export function PaperReadingProgress({ paper }: { paper: ResearchPaper }) {
  const { update } = useReadingProgress(paper.id);
  const markCompleted = useResearchStore((s) => s.markCompleted);
  const addToQueue = useResearchStore((s) => s.addToQueue);
  return (
    <section className="rounded-xl bg-surface-subtle p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-ink">Reading progress</h3>
        <span className="text-sm font-bold text-primary">{paper.progress}%</span>
      </div>
      <ReadingProgress progress={paper.progress} className="mt-2 w-full" />
      <input type="range" min={0} max={100} step={5} value={paper.progress}
        onChange={(e) => update(Number(e.target.value))}
        aria-label={`Update reading progress for ${paper.title}`}
        className="mt-3 w-full accent-primary-filled" />
      <div className="mt-2 flex flex-wrap gap-2">
        <Btn variant="soft" onClick={() => markCompleted(paper.id)}>
          <CheckCircle2 aria-hidden className="h-4 w-4" />Mark completed</Btn>
        {paper.queuePriority === null ? (
          <Btn onClick={() => addToQueue(paper.id)}>Add to reading queue</Btn>
        ) : <span className="self-center text-xs font-medium text-muted">In reading queue · priority {paper.queuePriority}</span>}
      </div>
    </section>
  );
}
