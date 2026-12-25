"use client";
import { useReadingQueue } from "../../hooks/useReadingQueue";
import { EmptyLibraryState } from "../states/EmptyLibraryState";
import { ReadingQueueItem } from "./ReadingQueueItem";
import { ReadingTarget } from "./ReadingTarget";
export function ReadingQueue() {
  const { queue } = useReadingQueue();
  return (
    <div className="space-y-4">
      <ReadingTarget completedThisWeek={1} />
      {queue.length ? (
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {queue.map((paper, i) => (
            <ReadingQueueItem key={paper.id} paper={paper} index={i} total={queue.length} />
          ))}
        </div>
      ) : <EmptyLibraryState message="Your reading queue is empty. Add papers from the Paper Details panel." />}
      <p className="text-xs text-muted">Reorder with the arrows — priority 1 is read next. Queue state is sample/local until the research backend exists.</p>
    </div>
  );
}
