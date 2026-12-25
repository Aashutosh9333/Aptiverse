"use client";
import { LiveSubmission } from "@/components/mock/LiveJourney";
import { CurrentRevision } from "./components/CurrentRevision";
import { RealReviewPanel } from "./components/RealReviewPanel";
import { ReviewBanner } from "./components/ReviewBanner";
import { SubmissionHeader } from "./components/SubmissionHeader";
import { SubmissionSidebar } from "./components/SubmissionSidebar";
import { SubmissionStats } from "./components/SubmissionStats";
import { SubmissionStepper } from "./components/SubmissionStepper";
import { SubmissionTabs } from "./components/SubmissionTabs";
import { TimelineFeed } from "./components/TimelineFeed";
import { useSubmissionTimeline } from "./hooks/useSubmissionTimeline";

// P10 Submission Timeline — live B03 review panel on top; illustrative
// SUB-1042 sections below stay labelled sample.
export function SubmissionTimeline() {
  const { submissionId, tab, setTab, expanded, setExpanded } = useSubmissionTimeline();

  return (
    <div>
      <LiveSubmission submissionId={submissionId} />
      <RealReviewPanel submissionId={submissionId} />
      <SubmissionHeader submissionId={submissionId} />
      <SubmissionStepper />
      <SubmissionStats />
      <SubmissionTabs tab={tab} onSelect={setTab} />

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          <ReviewBanner />
          <TimelineFeed expanded={expanded} onToggleExpanded={() => setExpanded(!expanded)} />
          <CurrentRevision />
        </div>

        <SubmissionSidebar submissionId={submissionId} />
      </div>
    </div>
  );
}
