// P17 constants (no data rows — queue data is real API state since B03).
import type { ReviewTab } from "../types/reviewQueue.types";

export const REVIEW_TABS: ReviewTab[] = [
  "All Pending",
  "Unassigned",
  "Assigned to Me",
  "Resubmissions",
  "Completed",
  "Review History",
];

/** Future domains stay visible but disabled until their adapter exists. */
export const TYPE_CHIPS = [
  "All Types",
  "Projects",
  "Open Source",
  "Coding Exercises",
  "Architecture",
  "Documentation",
];
export const FUTURE_TYPE_CHIPS = new Set([
  "Coding Exercises",
  "Architecture",
  "Documentation",
]);

export const REVIEW_GUIDELINES = [
  "Evaluate against acceptance criteria, not personal style.",
  "Blocking feedback must be specific and actionable.",
  "Never review your own submission.",
  "Accept only when all required criteria pass; evidence is issued once.",
  "Target substantive review within 48 hours. No acceptance-rate leaderboard.",
];
