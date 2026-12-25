"use client";
import { ContentReviewPanel } from "./ContentReviewPanel";
import { ContentReviewTable } from "./ContentReviewTable";
export function ContentReviewQueue() {
  return (
    <section className="mt-4 space-y-4">
      <h2 className="font-display text-lg font-bold text-ink">Review & Publishing Queue</h2>
      <div className="grid items-start gap-4 xl:grid-cols-[1fr_380px]">
        <ContentReviewTable />
        <ContentReviewPanel />
      </div>
    </section>
  );
}
