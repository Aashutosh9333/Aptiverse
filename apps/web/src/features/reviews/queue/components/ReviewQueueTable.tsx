"use client";
import type { ReviewRow, ReviewRowHandlers } from "../types/reviewQueue.types";
import { ReviewPagination } from "./ReviewPagination";
import { ReviewQueueRow } from "./ReviewQueueRow";

interface Props extends ReviewRowHandlers {
  rows: ReviewRow[];
  total: number;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
}

const COLUMNS = ["Submission", "Developer", "Technology", "Status", "Waiting Time", "Reviewer", "Action"];

export function ReviewQueueTable({ rows, total, page, limit, onPageChange, onPreview, onClaim, claimDisabled }: Props) {
  return (
    <section className="overflow-x-auto rounded-2xl border border-border bg-surface" aria-label="Review queue table">
      {rows.length === 0 ? (
        <p className="p-10 text-center text-sm text-muted">No submissions in this view.</p>
      ) : (
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
              {COLUMNS.map((c) => (
                <th key={c} className="px-4 py-3 font-semibold">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <ReviewQueueRow key={row.reviewRequestId} row={row} onPreview={onPreview} onClaim={onClaim} claimDisabled={claimDisabled} />
            ))}
          </tbody>
        </table>
      )}
      <ReviewPagination showing={rows.length} total={total} page={page} limit={limit} onPageChange={onPageChange} />
    </section>
  );
}
