"use client";
import { ReviewQueueTable } from "../components/ReviewQueueTable";
import type { ReviewRow, ReviewRowHandlers } from "../types/reviewQueue.types";

interface Props extends ReviewRowHandlers {
  rows: ReviewRow[];
  total: number;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
}

/** All Pending — rows are server-filtered/paginated by the B03 queue API. */
export function PendingReviewsTab({ rows, ...handlers }: Props) {
  return <ReviewQueueTable rows={rows} {...handlers} />;
}
