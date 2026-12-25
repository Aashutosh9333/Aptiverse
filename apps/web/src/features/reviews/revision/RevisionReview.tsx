"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import { AcceptanceCriteriaPanel } from "./components/AcceptanceCriteriaPanel";
import { ChangedFilesPanel } from "./components/ChangedFilesPanel";
import { ContributorCard } from "./components/ContributorCard";
import { DecisionPanel } from "./components/DecisionPanel";
import { DemoRevisionReview } from "./components/DemoRevisionReview";
import { DiffPanel } from "./components/DiffPanel";
import { PreviousFeedbackPanel } from "./components/PreviousFeedbackPanel";
import { ReviewMetrics } from "./components/ReviewMetrics";
import { ReviewSummaryPanel } from "./components/ReviewSummaryPanel";
import { ReviewTabs } from "./components/ReviewTabs";
import { ReviewTopBar } from "./components/ReviewTopBar";
import { RevisionHeader } from "./components/RevisionHeader";
import { StickyReviewBar } from "./components/StickyReviewBar";
import { useRevisionReview } from "./hooks/useRevisionReview";

// P11 Review a Revision — B03 real workspace. Route id may be a submission
// id (SUB-…/SUB-PRJ-…) or a review-request id. Composition only.
export function RevisionReview() {
  const params = useParams();
  const revisionId = String(params.revisionId ?? "");
  const review = useRevisionReview(revisionId);
  const item = review.item;

  if (review.meLoading || (review.signedIn && review.isLoading)) {
    return <p className="p-10 text-center text-sm text-muted">Loading review workspace…</p>;
  }
  if (!review.signedIn) {
    // Guest = labelled demo workflow only; real drafts/decisions need a
    // reviewer session and are never shown to guests.
    return <DemoRevisionReview revisionId={revisionId} />;
  }
  if (review.error || !item) {
    const err = review.error;
    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-8 text-center" role="alert">
        <h1 className="font-display text-2xl font-bold">Review unavailable</h1>
        <p className="mt-2 text-sm text-muted">
          {err instanceof ApiError
            ? `${err.message} (${err.code})`
            : "This review could not be loaded. It may not exist, or you may not have access to it."}
        </p>
        <Link href="/reviews" className="mt-5 inline-block rounded-[10px] border border-border px-5 py-3 font-semibold">
          Back to Review Queue
        </Link>
      </section>
    );
  }

  const editable = item.eligibility.canDecide && item.status !== "DECIDED";
  const previousResolved = review.previousFeedback.filter((f) => f.resolved).length;
  const draftFeedbackCount = item.feedback.filter((f) => f.visibility === "draft").length;

  return (
    <div>
      <ReviewTopBar submissionId={item.submissionId} />
      <RevisionHeader
        item={item}
        draftSaved={review.draftSaved}
        busy={review.busy}
        onSaveDraft={review.saveDraft}
        onClaim={review.claim}
        onToggleSubmit={review.toggleSubmit}
      />
      <ReviewMetrics
        passed={review.passed}
        evaluated={review.evaluated}
        requiredTotal={review.requiredTotal}
        revisionCount={item.revisions.length}
        previousResolved={previousResolved}
        previousTotal={review.previousFeedback.length}
        draftSaved={review.draftSaved}
        finalized={item.status === "DECIDED"}
      />
      <ReviewTabs
        tab={review.tab}
        onTabChange={review.setTab}
        criteriaCount={item.rubric.criteria.length}
        feedbackCount={item.feedback.length}
        revisionCount={item.revisions.length}
      />

      <div className="mt-6 grid items-start gap-4 xl:grid-cols-[230px_1fr_300px]">
        <ChangedFilesPanel item={item} />
        <DiffPanel
          item={item}
          tab={review.tab}
          draftFeedbackText={review.draftFeedbackText}
          onDraftFeedbackTextChange={review.setDraftFeedbackText}
          onAddDraftFeedback={review.addDraftFeedback}
          onResolveFeedback={review.resolveFeedback}
          busy={review.busy}
        />
        <aside className="space-y-4 xl:sticky xl:top-24">
          <AcceptanceCriteriaPanel
            criteria={review.criteria}
            passed={review.passed}
            requiredTotal={review.requiredTotal}
            editable={editable}
            busy={review.busy}
            onToggleCriterion={review.toggleCriterion}
            onCriterionFeedback={review.setCriterionFeedback}
          />
          <PreviousFeedbackPanel feedback={review.previousFeedback} currentRevisionN={item.revisionN} />
          <ContributorCard item={item} />
          <ReviewSummaryPanel
            passed={review.passed}
            evaluated={review.evaluated}
            requiredTotal={review.requiredTotal}
            totalScore={item.score.totalScore}
            previousResolved={previousResolved}
            previousTotal={review.previousFeedback.length}
            draftFeedbackCount={draftFeedbackCount}
            draftSaved={review.draftSaved}
            editable={editable}
            onSaveDraft={review.saveDraft}
            onToggleSubmit={review.toggleSubmit}
          />
        </aside>
      </div>

      <DecisionPanel
        item={item}
        passed={review.passed}
        requiredTotal={review.requiredTotal}
        blockingOpen={review.blockingOpen}
        canAccept={review.canAccept}
        feedbackText={review.feedbackText}
        decisionMsg={review.decisionMsg}
        busy={review.busy}
        onFeedbackTextChange={review.setFeedbackText}
        onDecide={review.decide}
        onClaim={review.claim}
      />
      <StickyReviewBar
        draftSaved={review.draftSaved}
        passed={review.passed}
        requiredTotal={review.requiredTotal}
        editable={editable}
        onSaveDraft={review.saveDraft}
        onToggleSubmit={review.toggleSubmit}
      />
    </div>
  );
}
