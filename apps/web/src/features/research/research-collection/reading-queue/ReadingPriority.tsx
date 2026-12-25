"use client";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useResearchStore } from "../../store/research-ui.store";
export function ReadingPriority({ paperId, priority, isFirst, isLast }: {
  paperId: string; priority: number; isFirst: boolean; isLast: boolean;
}) {
  const moveInQueue = useResearchStore((s) => s.moveInQueue);
  const cls = "rounded-md p-1 text-muted hover:bg-surface-subtle disabled:opacity-30";
  return (
    <span className="flex items-center gap-1">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-pill text-xs font-bold text-primary-strong">{priority}</span>
      <button type="button" aria-label="Move up in queue" disabled={isFirst} onClick={() => moveInQueue(paperId, -1)} className={cls}>
        <ArrowUp aria-hidden className="h-3.5 w-3.5" /></button>
      <button type="button" aria-label="Move down in queue" disabled={isLast} onClick={() => moveInQueue(paperId, 1)} className={cls}>
        <ArrowDown aria-hidden className="h-3.5 w-3.5" /></button>
    </span>
  );
}
