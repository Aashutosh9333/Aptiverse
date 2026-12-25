"use client";
import { ContentReviewQueue } from "../reviews/ContentReviewQueue";
import { PublishingReadiness } from "./PublishingReadiness";
/** Review & Publishing state (P28-H): queue plus readiness for the selected path. */
export function PublishingReviewPanel() {
  return (
    <div className="space-y-4">
      <ContentReviewQueue />
      <PublishingReadiness />
    </div>
  );
}
