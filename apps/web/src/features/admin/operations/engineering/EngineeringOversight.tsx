"use client";
import { SampleNote } from "../components/ops-ui";
import { EvidenceManagement } from "./EvidenceManagement";
import { ReviewerWorkload } from "./ReviewerWorkload";
import { SubmissionMonitoring } from "./SubmissionMonitoring";

/** State P30-H: Projects & Reviews oversight. */
export function EngineeringOversight() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Projects & Reviews</h2>
        <p className="mt-1 text-sm text-muted">Submission flow, reviewer capacity and evidence integrity.</p>
      </div>
      <SampleNote />
      <SubmissionMonitoring />
      <div className="grid gap-4 xl:grid-cols-2">
        <ReviewerWorkload />
        <EvidenceManagement />
      </div>
    </div>
  );
}
