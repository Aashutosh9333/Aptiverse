import { api } from "@/lib/api";

// B03 assignment writes: claim is atomic server-side (one active assignment
// per request); release/reassign/conflict return work to the queue with a
// recorded reason. Errors surface to the caller — never swallowed.
export const reviewAssignmentApi = {
  claim: (reviewRequestId: string) =>
    api(`/api/v1/review-requests/${encodeURIComponent(reviewRequestId)}/claim`, {
      method: "POST",
      body: "{}",
    }),
  release: (reviewRequestId: string, reason?: string) =>
    api(`/api/v1/review-requests/${encodeURIComponent(reviewRequestId)}/release`, {
      method: "POST",
      body: JSON.stringify(reason ? { reason } : {}),
    }),
  requestReassignment: (reviewRequestId: string, reason: string) =>
    api(`/api/v1/reviews/${encodeURIComponent(reviewRequestId)}/reassignment`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  reportConflict: (reviewRequestId: string, reason: string) =>
    api(`/api/v1/reviews/${encodeURIComponent(reviewRequestId)}/conflict-of-interest`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
};
