// B03 rubric definitions (reference data) + deterministic scoring.
//
// Two domains today (contribution, project); a future domain adds one entry
// here + a subject adapter — the engine itself does not change. Each rubric
// has 10 REQUIRED criteria, preserving the pre-B03 acceptance rule exactly
// ("all 10 criteria pass" ⇔ required-weighted total 100 at threshold 100),
// plus optional criteria that are reported but never block acceptance.
// Published rubric versions are immutable: changing a rubric means adding a
// new version entry here (and seeding it); existing requests keep pointing
// at the version they were created under.

export type ReviewDomain = "contribution" | "project";
export const REVIEW_DOMAINS: ReviewDomain[] = ["contribution", "project"];

export interface RubricCriterionDef {
  key: string;
  title: string;
  description: string;
  required: boolean;
  weight: number;
  maxScore: number;
  feedbackRequired: boolean;
}

export interface RubricDef {
  id: string;
  domain: ReviewDomain;
  title: string;
  description: string;
  version: number;
  versionId: string;
  passThreshold: number;
  criteria: RubricCriterionDef[];
}

const req = (
  key: string,
  title: string,
  description: string,
): RubricCriterionDef => ({
  key,
  title,
  description,
  required: true,
  weight: 1,
  maxScore: 1,
  feedbackRequired: true,
});
const opt = (
  key: string,
  title: string,
  description: string,
): RubricCriterionDef => ({
  key,
  title,
  description,
  required: false,
  weight: 1,
  maxScore: 1,
  feedbackRequired: false,
});

export const RUBRIC_DEFS: RubricDef[] = [
  {
    id: "rubric-contribution",
    domain: "contribution",
    title: "Open Source Contribution Rubric",
    description:
      "Acceptance criteria for contribution-task revisions (P09/P11). All required criteria must pass.",
    version: 1,
    versionId: "rubric-contribution-v1",
    passThreshold: 100,
    criteria: [
      req("ac-01", "Requirements implemented", "The task brief and acceptance criteria are fully implemented."),
      req("ac-02", "Code quality & typing", "Code is readable, typed where applicable, and follows project conventions."),
      req("ac-03", "Component / API design", "Interfaces are composable and match the specified props/API contract."),
      req("ac-04", "Responsive behaviour", "Layout and behaviour work across mobile, tablet and desktop widths."),
      req("ac-05", "Accessibility", "Semantics, labels, focus and keyboard behaviour meet WCAG 2.1 AA intent."),
      req("ac-06", "State & edge cases", "Empty, loading, error and boundary states are handled deliberately."),
      req("ac-07", "No regressions", "Existing behaviour is preserved; no unrelated changes in the revision."),
      req("ac-08", "Performance", "No obvious performance regressions (renders, queries, bundle)."),
      req("ac-09", "Tests & artifacts", "Tests/artifacts demonstrate the change and pass as submitted."),
      req("ac-10", "Documentation", "README/JSDoc/notes explain usage and decisions where relevant."),
      opt("ac-11", "Polish beyond brief", "Optional: extra polish that goes beyond the task brief."),
      opt("ac-12", "Reusable abstraction", "Optional: the work creates a reusable abstraction for future tasks."),
    ],
  },
  {
    id: "rubric-project",
    domain: "project",
    title: "Project Workspace Rubric",
    description:
      "Acceptance criteria for project-workspace submissions (P16). All required criteria must pass; 100% task progress alone is never evidence.",
    version: 1,
    versionId: "rubric-project-v1",
    passThreshold: 100,
    criteria: [
      req("pc-01", "Functional requirements", "The project's functional requirements are demonstrably met."),
      req("pc-02", "Architecture & structure", "Codebase structure and architecture decisions are coherent and documented."),
      req("pc-03", "Data & API design", "Data model and API boundaries are sound, validated and authorized server-side."),
      req("pc-04", "User experience", "Core flows are usable, responsive and accessible."),
      req("pc-05", "Error & edge handling", "Failure, empty and boundary states are handled deliberately."),
      req("pc-06", "Security basics", "Auth, input validation and secret handling follow safe defaults."),
      req("pc-07", "Testing evidence", "Test cases/artifacts in the workspace demonstrate verified behaviour."),
      req("pc-08", "Repository quality", "Repository is organized, runnable from its README, and free of secrets."),
      req("pc-09", "Deployment / demo", "A deployment or documented local run path demonstrates the project."),
      req("pc-10", "Summary & reflection", "Submission summary honestly describes scope, limits and decisions."),
      opt("pc-11", "Stretch features", "Optional: features beyond the required milestones."),
      opt("pc-12", "Presentation polish", "Optional: demo/presentation polish beyond requirements."),
    ],
  },
];

export function rubricDefFor(domain: ReviewDomain): RubricDef {
  const def = RUBRIC_DEFS.find((r) => r.domain === domain);
  if (!def) throw new Error(`No rubric defined for domain ${domain}`);
  return def;
}

export interface CriterionScoreInput {
  criterionId: string;
  required: boolean;
  weight: number;
  maxScore: number;
  score: number | null;
}

export interface ScoreResult {
  /** Required-weighted score 0–100, rounded to 2dp. Missing = 0. */
  totalScore: number;
  /** Optional-criteria score 0–100 (reported only), null when none scored. */
  optionalScore: number | null;
  criteriaPassed: number;
  criteriaTotal: number;
  requiredPassed: number;
  requiredTotal: number;
  missingRequired: string[];
  failedRequired: string[];
  allRequiredPassed: boolean;
}

/** A criterion passes only at full score (preserves boolean AC semantics). */
export function criterionPassed(score: number, maxScore: number): boolean {
  return score >= maxScore;
}

/**
 * Deterministic scoring: total = Σ(score/maxScore × weight) / Σ(weight) × 100
 * over REQUIRED criteria only, so optional criteria can never block or
 * rescue acceptance. Pure function — unit tested.
 */
export function computeScore(criteria: CriterionScoreInput[]): ScoreResult {
  const required = criteria.filter((c) => c.required);
  const optional = criteria.filter((c) => !c.required);
  const weighted = (list: CriterionScoreInput[]) => {
    const totalWeight = list.reduce((a, c) => a + c.weight, 0);
    if (totalWeight === 0) return null;
    const earned = list.reduce(
      (a, c) =>
        a + (c.score === null ? 0 : (c.score / c.maxScore) * c.weight),
      0,
    );
    return Math.round((earned / totalWeight) * 10000) / 100;
  };
  const missingRequired = required
    .filter((c) => c.score === null)
    .map((c) => c.criterionId);
  const failedRequired = required
    .filter((c) => c.score !== null && !criterionPassed(c.score, c.maxScore))
    .map((c) => c.criterionId);
  const requiredPassed = required.filter(
    (c) => c.score !== null && criterionPassed(c.score, c.maxScore),
  ).length;
  return {
    totalScore: weighted(required) ?? 0,
    optionalScore: optional.some((c) => c.score !== null)
      ? weighted(optional)
      : null,
    criteriaPassed: requiredPassed,
    criteriaTotal: required.length,
    requiredPassed,
    requiredTotal: required.length,
    missingRequired,
    failedRequired,
    allRequiredPassed:
      missingRequired.length === 0 && failedRequired.length === 0,
  };
}

/** Acceptance gate: every required criterion passed AND threshold met. */
export function acceptanceAllowed(
  score: ScoreResult,
  passThreshold: number,
): boolean {
  return score.allRequiredPassed && score.totalScore >= passThreshold;
}
