export interface ReviewFeedbackItem { author: string; date: string; text: string }
export interface ContentReview {
  id: string; title: string; kind: string; pathId: string; submittedBy: string; submitted: string;
  status: "Pending" | "Approved" | "Changes Requested"; reviewer: string;
  criteria: { label: string; met: boolean }[]; feedback: ReviewFeedbackItem[]; entityType?: string; entityId?: string;
}
