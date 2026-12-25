"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import { RecentReviewActivity } from "./components/RecentReviewActivity";
import { ReviewFilters } from "./components/ReviewFilters";
import { ReviewOverviewMetrics } from "./components/ReviewOverviewMetrics";
import { ReviewPerformanceCard } from "./components/ReviewPerformanceCard";
import { ReviewQueueHeader } from "./components/ReviewQueueHeader";
import { ReviewQueueTabs } from "./components/ReviewQueueTabs";
import { ReviewSearch } from "./components/ReviewSearch";
import { ReviewSortControl } from "./components/ReviewSortControl";
import { ReviewerWorkloadCard } from "./components/ReviewerWorkloadCard";
import { SubmissionTypeChips } from "./components/SubmissionTypeChips";
import { ClaimReviewDialog } from "./dialogs/ClaimReviewDialog";
import { ConflictOfInterestDialog } from "./dialogs/ConflictOfInterestDialog";
import { ReassignmentRequestDialog } from "./dialogs/ReassignmentRequestDialog";
import { ReleaseAssignmentDialog } from "./dialogs/ReleaseAssignmentDialog";
import { ReviewGuidelinesDialog } from "./dialogs/ReviewGuidelinesDialog";
import { ReviewFiltersDrawer } from "./drawers/ReviewFiltersDrawer";
import { ReviewerPreferencesDrawer } from "./drawers/ReviewerPreferencesDrawer";
import { SubmissionPreviewDrawer } from "./drawers/SubmissionPreviewDrawer";
import { useReviewAssignment } from "./hooks/useReviewAssignment";
import { useReviewFilters } from "./hooks/useReviewFilters";
import { useReviewHistory } from "./hooks/useReviewHistory";
import { useReviewQueue } from "./hooks/useReviewQueue";
import { useReviewerPreferences } from "./hooks/useReviewerPreferences";
import { useReviewerWorkload } from "./hooks/useReviewerWorkload";
import { CompletedReviewsTab } from "./tabs/CompletedReviewsTab";
import { MyReviewsTab } from "./tabs/MyReviewsTab";
import { PendingReviewsTab } from "./tabs/PendingReviewsTab";
import { ResubmissionsTab } from "./tabs/ResubmissionsTab";
import { ReviewHistoryTab } from "./tabs/ReviewHistoryTab";
import { UnassignedReviewsTab } from "./tabs/UnassignedReviewsTab";
import type { ReviewDrawerKind, ReviewRow, ReviewTab } from "./types/reviewQueue.types";

// P17 Review Queue — composition only. B03: all rows/counts/workload are
// real API state (TanStack Query); guests and non-reviewers get labelled
// states, never sample data.
export function ReviewQueue() {
  const filters = useReviewFilters();
  const queue = useReviewQueue(filters.scope, filters.params);
  const preferences = useReviewerPreferences(queue.isReviewer);
  const serverWorkload = queue.summary?.workload;
  const workload = useReviewerWorkload(
    serverWorkload?.myActive ?? 0,
    preferences.capacity,
    preferences.available,
  );
  const history = useReviewHistory(queue.isReviewer);
  const [preview, setPreview] = useState<ReviewRow | null>(null);
  const [drawer, setDrawer] = useState<ReviewDrawerKind | null>(null);
  const [msg, setMsg] = useState("");
  const closePreview = useCallback(() => setPreview(null), []);
  const assignment = useReviewAssignment({
    workload,
    currentUserId: queue.me?.id ?? null,
    onMessage: setMsg,
    onClosePreview: closePreview,
  });

  if (queue.meLoading) {
    return <p className="p-10 text-center text-sm text-muted">Loading review queue…</p>;
  }
  if (!queue.signedIn) {
    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-8 text-center">
        <h1 className="font-display text-2xl font-bold">Review Queue</h1>
        <p className="mt-2 text-sm text-muted">
          Sign in with a reviewer account to see the live review queue. Guest
          browsing never shows sample submissions as if they were real.
        </p>
        <Link href="/home" className="mt-5 inline-block rounded-[10px] bg-primary-filled px-5 py-3 font-semibold text-white">
          Go to sign in
        </Link>
      </section>
    );
  }
  if (!queue.isReviewer) {
    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-8 text-center" role="alert">
        <h1 className="font-display text-2xl font-bold">Reviewer access required</h1>
        <p className="mt-2 text-sm text-muted">
          You are signed in as {queue.me?.name}, but this account does not have
          the reviewer role. The queue, assignments and decisions are
          reviewer-only and enforced by the backend.
        </p>
        <Link href="/submissions" className="mt-5 inline-block rounded-[10px] border border-border px-5 py-3 font-semibold">
          View your submissions
        </Link>
      </section>
    );
  }

  const handlers = {
    onPreview: setPreview,
    onClaim: (row: ReviewRow) => assignment.open("claim", row),
    claimDisabled: !workload.canClaim || assignment.busy,
  };
  const tabProps = {
    rows: queue.rows,
    total: queue.meta?.total ?? 0,
    page: filters.page,
    limit: 10,
    onPageChange: filters.setPage,
    ...handlers,
  };
  const tabViews: Record<ReviewTab, React.ReactNode> = {
    "All Pending": <PendingReviewsTab {...tabProps} />,
    Unassigned: <UnassignedReviewsTab {...tabProps} />,
    "Assigned to Me": <MyReviewsTab {...tabProps} />,
    Resubmissions: <ResubmissionsTab {...tabProps} />,
    Completed: <CompletedReviewsTab {...tabProps} />,
    "Review History": <ReviewHistoryTab {...tabProps} />,
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-4">
      <ReviewQueueHeader
        available={preferences.available}
        onToggleAvailable={preferences.toggleAvailable}
        onOpenGuidelines={() => assignment.open("guidelines")}
        onOpenActivity={() => filters.setTab("Review History")}
      />
      {msg ? <p role="status" className="text-sm font-medium text-primary-strong">{msg}</p> : null}
      {queue.error ? (
        <p role="alert" className="rounded-xl bg-error-soft/60 px-4 py-3 text-sm font-medium text-error-strong">
          {queue.error instanceof ApiError
            ? `${queue.error.message} (${queue.error.code})`
            : "Could not load the review queue."}{" "}
          <button onClick={queue.refetch} className="font-bold underline">Retry</button>
        </p>
      ) : null}
      <ReviewOverviewMetrics summary={queue.summary} avgReviewTime={history.performance.avgReviewTime} />
      <ReviewerWorkloadCard
        workload={workload}
        expertise={preferences.expertise}
        onManagePreferences={() => setDrawer("preferences")}
      />
      <ReviewQueueTabs tab={filters.tab} onTabChange={filters.setTab} summary={queue.summary} />
      <div className="flex flex-wrap items-center gap-2">
        <ReviewSearch query={filters.query} onQueryChange={filters.setQuery} />
        <ReviewFilters onOpenFilters={() => setDrawer("filters")} />
        <ReviewSortControl
          sort={filters.sort}
          onSortChange={filters.setSort}
          onRefresh={() => { queue.refetch(); setMsg("Queue refreshed."); }}
        />
      </div>
      <SubmissionTypeChips chip={filters.chip} onChipChange={filters.setChip} showing={queue.rows.length} />
      {queue.isLoading ? (
        <p className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted">Loading reviews…</p>
      ) : (
        tabViews[filters.tab]
      )}
      <section className="grid gap-4 xl:grid-cols-2">
        <RecentReviewActivity activity={history.activity} onViewHistory={() => filters.setTab("Review History")} />
        <ReviewPerformanceCard {...history.performance} myActive={workload.myActive} />
      </section>

      {preview ? (
        <SubmissionPreviewDrawer
          row={preview}
          onClose={closePreview}
          onRelease={(row) => assignment.open("release", row)}
          onReassign={(row) => assignment.open("reassign", row)}
          onConflict={(row) => assignment.open("conflict", row)}
        />
      ) : null}
      {drawer === "filters" ? (
        <ReviewFiltersDrawer
          chip={filters.chip}
          onChipChange={filters.setChip}
          onReset={filters.resetFilters}
          onClose={() => setDrawer(null)}
        />
      ) : null}
      {drawer === "preferences" ? (
        <ReviewerPreferencesDrawer
          available={preferences.available}
          onAvailableChange={preferences.setAvailable}
          capacity={preferences.capacity}
          onCapacityChange={preferences.setCapacity}
          expertise={preferences.expertise}
          onSave={() => { preferences.save(); setDrawer(null); setMsg("Reviewer preferences saved."); }}
          onClose={() => setDrawer(null)}
        />
      ) : null}

      {assignment.dialog === "claim" ? (
        <ClaimReviewDialog
          row={assignment.dialogRow}
          myActive={workload.myActive}
          capacity={preferences.capacity}
          onConfirm={assignment.confirmClaim}
          onClose={assignment.close}
        />
      ) : null}
      {assignment.dialog === "guidelines" ? (
        <ReviewGuidelinesDialog onDismiss={assignment.dismissGuidelines} onClose={assignment.close} />
      ) : null}
      {assignment.dialog === "release" ? (
        <ReleaseAssignmentDialog row={assignment.dialogRow} onConfirm={assignment.confirmRelease} onClose={assignment.close} />
      ) : null}
      {assignment.dialog === "reassign" ? (
        <ReassignmentRequestDialog onSubmit={assignment.submitReassignment} onClose={assignment.close} />
      ) : null}
      {assignment.dialog === "conflict" ? (
        <ConflictOfInterestDialog onSubmit={assignment.submitConflict} onClose={assignment.close} />
      ) : null}
    </div>
  );
}
