import type {
  ChecklistItem, DetailRow, MetaItem, SubmissionStat,
} from "../types/submission.types";

// P10 Submission Timeline — illustrative SUB-1042 content (demo data).
export const submissionSteps = [
  "1. Task Claimed", "2. Implementation", "3. Submitted",
  "4. Technical Review", "5. Accepted", "6. Evidence",
];
export const submissionTabs = [
  "Timeline", "Revisions (2)", "Review Feedback (3)",
  "Acceptance Criteria (10)", "Artifacts (4)", "Discussion",
];
export const submissionTechTags = ["React", "TypeScript", "Tailwind CSS", "Vitest"];

export const submissionStats: SubmissionStat[] = [
  { label: "Current Revision", value: "v2", sub: "2 submitted revisions" },
  { label: "Acceptance Criteria", value: "8/10", sub: "Confirmed in previous review" },
  { label: "Review Feedback", value: "03", sub: "2 addressed · 1 awaiting confirmation" },
  { label: "Review Status", value: "In Review", sub: "Revision 2 submitted" },
];

export const reviewBannerMeta: MetaItem[] = [
  ["Revision", "v2"], ["Submitted", "Dec 24, 2026 · 10:30 AM"],
  ["Reviewer", "Sarah Chen"], ["Review status", "In Progress"],
];

export const currentRevisionMeta: MetaItem[] = [
  ["Revision number", "2"], ["Contributor", "Alex Morgan"], ["Submitted", "Dec 24, 2026"],
  ["Pull request", "#128"], ["Branch", "feat/APT-104-course-progress"],
  ["Commit reference", "a8f42c1 — Demo"],
];

export const revision2Summary = [
  "Improved accessible progressbar attributes",
  "Added handling for invalid progress values",
  "Expanded unit test coverage",
  "Updated component documentation",
];

export const revision2Artifacts = [
  "Pull request reference", "Test report", "Component screenshot", "Implementation notes",
];

export const changesRequested = [
  "Improve accessible progressbar attributes",
  "Handle invalid numeric values",
  "Add tests for boundary conditions",
];

export const currentRevisionSummary = [
  "Added full ARIA progressbar role & value attributes",
  "Clamped out-of-range numeric inputs safely",
  "Added 12 new Vitest boundary test cases",
];

export const technicalDecisions = [
  "Separated visual bar from semantic ARIA wrapper",
  "Used Tailwind CSS design tokens for theme parity",
  "Zero external animation dependencies",
];

export const reviewChecklist: ChecklistItem[] = [
  ["Functional requirements", true], ["Component architecture", true],
  ["Responsive behaviour", true], ["Coding conventions", true],
  ["Input validation", true], ["Accessibility", false],
];

export const reviewerSkills = ["React", "TypeScript", "Web Accessibility"];

export const evidenceSkills = [
  "Component Architecture", "Frontend Engineering", "TypeScript", "Software Testing", "Accessibility",
];

/** Sidebar submission details; the id comes from the route. */
export function submissionDetails(submissionId: string): DetailRow[] {
  return [
    ["Submission ID", submissionId], ["Task ID", "APT-104"], ["Status", "Under Review"],
    ["Current revision", "v2"], ["Contributor", "Alex Morgan"],
    ["First submitted", "Dec 22, 2026"], ["Last updated", "Dec 24, 2026"],
    ["Review rounds", "2"], ["Contribution source", "Aptiverse-managed"],
  ];
}
