"use client";
import { RotateCcw } from "lucide-react";
import type { ReviewSort } from "../types/reviewQueue.types";

interface Props {
  sort: ReviewSort;
  onSortChange: (sort: ReviewSort) => void;
  onRefresh: () => void;
}

export function ReviewSortControl({ sort, onSortChange, onRefresh }: Props) {
  return (
    <>
      <label className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-3 py-2.5 text-sm">
        Sort by:
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as ReviewSort)}
          aria-label="Sort reviews"
          className="bg-transparent font-semibold outline-none"
        >
          <option>Oldest First</option>
          <option>Newest First</option>
          <option>Title A–Z</option>
        </select>
      </label>
      <button
        aria-label="Refresh queue"
        onClick={onRefresh}
        className="rounded-[10px] border border-border bg-surface p-2.5 text-muted"
      >
        <RotateCcw size={16} />
      </button>
    </>
  );
}
