// P11 Review a Revision — shared types (B03 real API shapes).
export type ReviewDecision = "accepted" | "changes-requested" | "rejected";
export type DecisionState = ReviewDecision | "submit" | null;

export interface RubricCriterion {
  id: string;
  key: string;
  title: string;
  description: string;
  required: boolean;
  weight: number;
  maxScore: number;
  feedbackRequired: boolean;
  position: number;
  result: { id: string; score: number; passed: boolean; feedback: string | null } | null;
}

export interface ReviewFeedbackItem {
  id: string;
  authorId: string;
  authorName: string;
  category: string;
  text: string;
  response: string | null;
  resolved: boolean;
  visibility: string;
  revisionN: number | null;
  createdAt: string;
}

export interface RevisionRow {
  id: string;
  n: number;
  prUrl: string | null;
  repositoryUrl: string | null;
  deploymentUrl: string | null;
  readmeUrl: string | null;
  summary: string;
  artifacts: string;
  acSelf: number;
  createdAt: string;
}

export interface ReviewDetail {
  id: string;
  reviewRequestId: string;
  submissionId: string;
  revisionN: number;
  domain: "contribution" | "project";
  title: string;
  kind: string;
  level: string;
  tech: string[];
  contributor: { id: string; name: string };
  status: string;
  outcome: string | null;
  dueAt: string;
  overdue: boolean;
  assignment: { id: string; reviewerName: string; mine: boolean } | null;
  reviewerName: string | null;
  evidenceId: string | null;
  subject: {
    taskId: string | null;
    projectId: string | null;
    projectSlug: string | null;
    contributorHref: string;
  };
  submission: { id: string; status: string; criteria: boolean[]; contributorId: string };
  revision: RevisionRow;
  revisions: RevisionRow[];
  rubric: {
    title: string;
    version: number;
    passThreshold: number;
    criteria: RubricCriterion[];
  };
  score: {
    totalScore: number;
    criteriaPassed: number;
    criteriaTotal: number;
    missingRequired: string[];
    failedRequired: string[];
    allRequiredPassed: boolean;
  };
  review: {
    id: string;
    status: string;
    summary: string;
    outcome: string | null;
    totalScore: number | null;
    version: number;
    mine: boolean;
  } | null;
  decision: {
    outcome: string;
    reason: string | null;
    totalScore: number;
    criteriaPassed: number;
    criteriaTotal: number;
    decidedAt: string;
  } | null;
  feedback: ReviewFeedbackItem[];
  history: { id: string; type: string; actorName: string | null; createdAt: string }[];
  eligibility: {
    isContributor: boolean;
    isReviewer: boolean;
    assignedToMe: boolean;
    canClaim: boolean;
    canDecide: boolean;
  };
}
