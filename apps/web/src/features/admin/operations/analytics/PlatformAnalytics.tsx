"use client";
import { SampleNote } from "../components/ops-ui";
import { AnalyticsFilters } from "./AnalyticsFilters";
import { HiringAnalytics } from "./HiringAnalytics";
import { LearningAnalytics } from "./LearningAnalytics";
import { ReviewAnalytics } from "./ReviewAnalytics";
import { UserAnalytics } from "./UserAnalytics";

/** State P30-B: Platform Analytics. */
export function PlatformAnalytics() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Platform Analytics</h2>
        <p className="mt-1 text-sm text-muted">Aggregate product analytics for the selected period.</p>
      </div>
      <AnalyticsFilters />
      <SampleNote />
      <div className="grid gap-4 xl:grid-cols-2">
        <UserAnalytics />
        <LearningAnalytics />
        <ReviewAnalytics />
        <HiringAnalytics />
      </div>
    </div>
  );
}
