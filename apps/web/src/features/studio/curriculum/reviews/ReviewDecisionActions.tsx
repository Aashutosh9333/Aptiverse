"use client";
import { useState } from "react";
import { Btn, inputCls, labelCls } from "../components/studio-ui";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import type { ContentReview } from "../types/contentReview.types";
export function ReviewDecisionActions({ review }: { review: ContentReview }) {
  const s = useCurriculumStore();
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const decide = (decision: "Approved" | "Changes Requested") => {
    if (decision === "Changes Requested" && feedback.trim().length < 10) { setError("Explain the requested changes (at least 10 characters)."); return; }
    s.decideReview(review.id, decision, feedback.trim());
    if (decision === "Approved") {
    }
    setFeedback(""); setError("");
  };
  return (
    <div className="space-y-3">
      <div><label className={labelCls}>Reviewer feedback</label>
        <textarea rows={3} className={inputCls} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="What should the author know?" />
        {error && <p className="mt-1 text-xs font-medium text-error-strong">{error}</p>}</div>
      <div className="flex flex-wrap gap-2">
        <Btn variant="primary" onClick={() => decide("Approved")}>Approve</Btn>
        <Btn variant="danger" onClick={() => decide("Changes Requested")}>Request Changes</Btn>
      </div>
      <p className="text-xs text-muted">Human approval is required before publishing. Decisions are recorded with feedback.</p>
    </div>
  );
}
