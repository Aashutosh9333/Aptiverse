// Shared types for the P17 Review Queue feature (B03: real API shapes).
export type ReviewStatus =
  | "Awaiting Review"
  | "Resubmitted"
  | "Under Review"
  | "Completed";

export interface ReviewRow {
  /** Submission id (display + P11 route). */
  id: string;
  reviewRequestId: string;
  submissionId: string;
  assignmentId: string | null;
  domain: "contribution" | "project";
  title: string;
  kind: string;
  level: string;
  version: string;
  revisionN: number;
  developer: string;
  contributorId: string;
  initials: string;
  tech: string[];
  status: ReviewStatus;
  rawStatus: string;
  outcome: string | null;
  waiting: string;
  waitingSince: string;
  dueAt: string;
  overdue: boolean;
  urgent?: boolean;
  reviewer: string;
  assignedToMe: boolean;
  resubmission: boolean;
  evidenceId: string | null;
  match?: boolean;
  matchedTech?: string[];
}

export type ReviewTab =
  | "All Pending"
  | "Unassigned"
  | "Assigned to Me"
  | "Resubmissions"
  | "Completed"
  | "Review History";

export type ReviewDrawerKind = "filters" | "preferences";
export type ReviewDialogKind = "claim" | "guidelines" | "release" | "reassign" | "conflict";
export type ReviewSort = "Oldest First" | "Newest First" | "Title A–Z";

export interface ReviewActivityItem {
  title: string;
  subtitle: string;
}

export interface ReviewerPreferences {
  available: boolean;
  capacity: number;
  expertise: string[];
}

export interface ReviewerWorkload {
  myActive: number;
  capacity: number;
  available: boolean;
  remaining: number;
  slots: boolean[];
  canClaim: boolean;
}

export interface QueueSummary {
  counts: {
    pending: number;
    unassigned: number;
    assignedToMe: number;
    inReview: number;
    resubmissions: number;
    completed: number;
    overdue: number;
  };
  workload: ReviewerWorkload & { expertise: string[] };
}

/** Handlers every queue tab / table row needs. */
export interface ReviewRowHandlers {
  onPreview: (row: ReviewRow) => void;
  onClaim: (row: ReviewRow) => void;
  claimDisabled: boolean;
}
