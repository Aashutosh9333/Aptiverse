import { api } from "@/lib/api";
import type { ReviewDecision, ReviewDetail } from "../types/revision.types";

// B03 P11 workspace API. Repository/PR URLs are displayed as links only —
// never fetched or executed by the client or server.
export const revisionApi = {
  detail: (id: string) =>
    api<{ item: ReviewDetail }>(`/api/v1/reviews/${encodeURIComponent(id)}`),
  claim: (requestId: string) =>
    api(`/api/v1/review-requests/${encodeURIComponent(requestId)}/claim`, {
      method: "POST",
      body: "{}",
    }),
  start: (assignmentId: string) =>
    api(`/api/v1/review-assignments/${encodeURIComponent(assignmentId)}/start`, {
      method: "POST",
      body: "{}",
    }),
  saveDraft: (id: string, summary: string, expectedVersion?: number) =>
    api<{ item: { version: number } }>(
      `/api/v1/reviews/${encodeURIComponent(id)}/draft`,
      {
        method: "PATCH",
        body: JSON.stringify({ summary, expectedVersion }),
      },
    ),
  putCriterion: (
    id: string,
    criterionId: string,
    score: number,
    feedback?: string,
    expectedVersion?: number,
  ) =>
    api<{ reviewVersion: number }>(
      `/api/v1/reviews/${encodeURIComponent(id)}/criteria/${encodeURIComponent(criterionId)}`,
      {
        method: "PUT",
        body: JSON.stringify({ score, feedback, expectedVersion }),
      },
    ),
  postFeedback: (id: string, text: string, category?: string) =>
    api(`/api/v1/reviews/${encodeURIComponent(id)}/feedback`, {
      method: "POST",
      body: JSON.stringify({ text, category }),
    }),
  decide: (
    id: string,
    decision: ReviewDecision,
    feedback: string,
    expectedVersion?: number,
  ) =>
    api<{
      ok: boolean;
      decision: string;
      evidenceId?: string;
      totalScore: number;
    }>(`/api/v1/reviews/${encodeURIComponent(id)}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision, feedback, expectedVersion }),
    }),
  resolveFeedback: (feedbackId: string, resolved: boolean) =>
    api(`/api/v1/review-feedback/${encodeURIComponent(feedbackId)}/resolve`, {
      method: "PATCH",
      body: JSON.stringify({ resolved }),
    }),
};
