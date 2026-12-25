"use client";
import type { ReviewRow } from "../types/reviewQueue.types";

interface Props {
  row: ReviewRow;
  onPreview: (row: ReviewRow) => void;
}

/** Submission cell: title (opens preview) + id/kind/level/version meta. */
export function ReviewSubmissionCard({ row, onPreview }: Props) {
  return (
    <>
      <button onClick={() => onPreview(row)} className="text-left font-semibold hover:text-primary">
        {row.title}
      </button>
      <p className="text-xs text-muted">{row.id} · {row.kind} · {row.level} · {row.version}</p>
    </>
  );
}
