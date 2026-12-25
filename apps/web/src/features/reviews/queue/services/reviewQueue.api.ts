import { api } from "@/lib/api";
import type {
  QueueSummary,
  ReviewActivityItem,
  ReviewRow,
  ReviewStatus,
} from "../types/reviewQueue.types";
import { calculateWaitingTime } from "../utils/calculateWaitingTime";

// B03 real queue reads. No sample fallback: guests/non-reviewers get the
// API's 401/403 and the page renders a labelled state.

export interface QueueItemApi {
  id: string;
  reviewRequestId: string;
  submissionId: string;
  domain: "contribution" | "project";
  title: string;
  kind: string;
  level: string;
  version: string;
  revisionN: number;
  tech: string[];
  contributor: { id: string; name: string };
  status: string;
  outcome: string | null;
  resubmission: boolean;
  waitingSince: string;
  dueAt: string;
  overdue: boolean;
  assignment: { id: string; reviewerName: string; mine: boolean } | null;
  reviewerName: string | null;
  expertiseMatch: { matched: string[]; score: number } | null;
  evidenceId: string | null;
}

export function toReviewRow(item: QueueItemApi): ReviewRow {
  const status: ReviewStatus =
    item.status === "DECIDED"
      ? "Completed"
      : item.status === "IN_REVIEW"
        ? "Under Review"
        : item.resubmission
          ? "Resubmitted"
          : "Awaiting Review";
  const initials = item.contributor.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");
  return {
    id: item.submissionId,
    reviewRequestId: item.reviewRequestId,
    submissionId: item.submissionId,
    assignmentId: item.assignment?.id ?? null,
    domain: item.domain,
    title: item.title,
    kind: item.kind,
    level: item.level,
    version: item.version,
    revisionN: item.revisionN,
    developer: item.contributor.name,
    contributorId: item.contributor.id,
    initials: initials || "?",
    tech: item.tech,
    status,
    rawStatus: item.status,
    outcome: item.outcome,
    waiting: calculateWaitingTime(new Date(item.waitingSince)),
    waitingSince: item.waitingSince,
    dueAt: item.dueAt,
    overdue: item.overdue,
    urgent: item.overdue,
    reviewer: item.reviewerName ?? "Unassigned",
    assignedToMe: Boolean(item.assignment?.mine),
    resubmission: item.resubmission,
    evidenceId: item.evidenceId,
    match: Boolean(item.expertiseMatch && item.expertiseMatch.matched.length > 0),
    matchedTech: item.expertiseMatch?.matched ?? [],
  };
}

export interface QueueListResponse {
  items: QueueItemApi[];
  meta: { total: number; page: number; limit: number; hasMore: boolean };
}

export const reviewQueueApi = {
  list: (scope: "queue" | "assigned" | "completed", params: URLSearchParams) =>
    api<QueueListResponse>(`/api/v1/reviews/${scope}?${params.toString()}`),
  summary: () => api<QueueSummary>("/api/v1/reviews/queue/summary"),
  analytics: () =>
    api<{
      completed: number;
      completedThisMonth: number;
      pending: number;
      inProgress: number;
      outcomes: Record<string, number>;
      turnaround: { avgHours: number | null; samples: number; note: string };
      last7Days: { date: string; completed: number }[];
    }>("/api/v1/reviews/me/analytics"),
  activity: () =>
    api<{
      items: {
        id: string;
        type: string;
        createdAt: string;
        submissionId: string;
        domain: string;
        revisionN: number;
        outcome: string | null;
      }[];
    }>("/api/v1/reviews/me/activity?limit=5"),
};

export function toActivityItem(item: {
  type: string;
  createdAt: string;
  submissionId: string;
  domain: string;
  revisionN: number;
  outcome: string | null;
}): ReviewActivityItem {
  const label =
    item.type === "DECIDED"
      ? `Decision: ${(item.outcome ?? "").replace(/_/g, " ").toLowerCase()}`
      : item.type.replace(/_/g, " ").toLowerCase();
  return {
    title: `${label} — ${item.submissionId}`,
    subtitle: `${new Date(item.createdAt).toLocaleString()} · ${item.domain} · revision ${item.revisionN}`,
  };
}
