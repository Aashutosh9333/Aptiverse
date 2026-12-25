"use client";
import { Card } from "../components/moderation-ui";
import { AppealDetails } from "./AppealDetails";
import { AppealReviewForm } from "./AppealReviewForm";
import { AppealDecision } from "./AppealDecision";
import { useAppealReview } from "../hooks/useAppealReview";
export function AppealsPanel() {
  const { appeals } = useAppealReview();
  return (
    <Card title="Appeals" desc="Appeals are reviewed against the original findings; reversal restores enforcement state.">
      <div className="space-y-4">
        {appeals.map((appeal) => (
          <article key={appeal.id} className="rounded-xl border border-border p-4">
            <div className="mb-2 flex justify-end"><AppealDecision appeal={appeal} /></div>
            <AppealDetails appeal={appeal} />
            {appeal.status === "Pending" ? <div className="mt-3"><AppealReviewForm appealId={appeal.id} /></div> : null}
          </article>
        ))}
      </div>
      {appeals.length === 0 ? <p className="text-sm text-muted">No appeals for this case yet. Suspended users can appeal from their account.</p> : null}
    </Card>
  );
}
