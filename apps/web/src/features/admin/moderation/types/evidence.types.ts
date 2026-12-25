export type EvidenceReviewStatus = "Reviewed" | "Pending Review" | "Rejected";
export interface ModerationEvidence {
  id: string; title: string; type: string; source: string;
  reviewStatus: EvidenceReviewStatus; capturedAt: string;
  description: string; hash: string; finding?: string;
}
