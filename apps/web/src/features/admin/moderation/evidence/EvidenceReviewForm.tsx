"use client";
import { useState } from "react";
import { Btn, Field, Textarea } from "../components/moderation-ui";
import { evidenceReviewSchema } from "../validation/evidence.schema";
import { useModerationStore } from "../store/moderation-ui.store";
export function EvidenceReviewForm({ evidenceId }: { evidenceId: string }) {
  const reviewEvidence = useModerationStore((s) => s.reviewEvidence);
  const [finding, setFinding] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = (status: "Reviewed" | "Rejected") => {
    const parsed = evidenceReviewSchema.safeParse({ finding, status });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Record a finding"); return; }
    reviewEvidence(evidenceId, status, finding);
  };
  return (
    <div className="space-y-3 border-t border-border pt-4">
      <Field label="Review finding" error={error ?? undefined}>
        <Textarea rows={3} value={finding} onChange={(e) => setFinding(e.target.value)}
          placeholder="What does this evidence establish, or fail to establish?" />
      </Field>
      <div className="flex gap-2">
        <Btn variant="primary" onClick={() => submit("Reviewed")}>Mark Reviewed</Btn>
        <Btn variant="danger" onClick={() => submit("Rejected")}>Reject Evidence</Btn>
      </div>
    </div>
  );
}
