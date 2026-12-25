import type {
  DemonstratedSkill,
  EvidenceArtifact,
  EvidenceCriterion,
  EvidenceMetric,
  JourneyStep,
  TechnicalDecision,
  VisibilityOption,
} from "../types/record.types";

// P12 illustrative fixture — EVD-1042, private by default. Live evidence
// (visibility/portfolio/revoke/export JSON against the mock store) is
// rendered by components/mock/LiveJourney's LiveEvidence panel; this
// fixture is the design's sample record shown below it.

export const EVIDENCE_TABS = [
  "Overview",
  "Demonstrated Skills (6)",
  "Acceptance Criteria (10)",
  "Artifacts (4)",
  "Review History",
  "Provenance",
] as const;

export const TECH_TAGS = ["React", "TypeScript", "Tailwind CSS", "Vitest", "Web Accessibility"] as const;

export const OWNER_SKILLS = ["React", "TypeScript", "Frontend Eng."] as const;

export const EVIDENCE_METRICS: EvidenceMetric[] = [
  { label: "Acceptance Criteria", value: "10/10", sub: "All required criteria passed" },
  { label: "Demonstrated Skills", value: "06", sub: "Supported by reviewer work" },
  { label: "Review Rounds", value: "02", sub: "Revision 2 accepted" },
  { label: "Evidence Artifacts", value: "04", sub: "Linked implementation artifacts" },
];

export const DEMONSTRATED_SKILLS: DemonstratedSkill[] = [
  { title: "React Component Architecture", area: "Frontend", description: "Composable props API supporting size, variant, and label states.", criteriaRefs: "AC-01 · AC-03 · AC-06" },
  { title: "TypeScript", area: "Language", description: "Strict interface definitions with discriminated union options.", criteriaRefs: "AC-02 · AC-10" },
  { title: "Web Accessibility", area: "Standards", description: "WCAG 2.1 AA compliant ARIA progressbar roles and labels.", criteriaRefs: "AC-05 · AC-07" },
  { title: "Responsive UI Development", area: "UI/UX", description: "Fluid container adaptation across mobile, tablet, and desktop.", criteriaRefs: "AC-04 · AC-08" },
  { title: "Software Testing", area: "Quality", description: "Vitest unit & edge-case assertions for boundary conditions.", criteriaRefs: "AC-09" },
  { title: "Engineering Documentation", area: "Communication", description: "Clear JSDoc comments, usage examples, and migration notes.", criteriaRefs: "AC-10" },
];

export const TECHNICAL_DECISIONS: TechnicalDecision[] = [
  { title: "1. Reusable component architecture", body: "Approach: Built a single stateless React functional primitive with configurable size and label props. Reason: Eliminates duplicated progress logic across 4 learning views." },
  { title: "2. Input normalization", body: "Approach: Added normalizeProgress() to clamp values between 0 and 100 and handle NaN. Reason: Prevents layout overflow from malformed API payloads." },
  { title: "3. Accessibility", body: "Approach: Bound role=\"progressbar\" with aria-valuenow, aria-valuemin, aria-valuemax. Reason: Ensures screen readers announce exact completion state." },
  { title: "4. Design system integration", body: "Approach: Mapped track and indicator to Aptiverse semantic tokens. Reason: Guarantees visual consistency across light and dark themes." },
  { title: "5. Testing", body: "Approach: Authored 14 Vitest + Testing Library assertions covering boundary values and ARIA attributes. Reason: Prevents regressions during future refactors." },
];

export const EVIDENCE_CRITERIA: EvidenceCriterion[] = [
  { id: "AC-01", requirement: "Renders deterministic progress bar from 0–100%" },
  { id: "AC-02", requirement: "Strict TypeScript props with exported types" },
  { id: "AC-03", requirement: "Supports compact and detailed display variants" },
  { id: "AC-04", requirement: "Clamps out-of-bounds and NaN inputs safely" },
  { id: "AC-05", requirement: "Includes role=\"progressbar\" and ARIA value attributes" },
  { id: "AC-06", requirement: "Provides accessible name via label or aria-label" },
  { id: "AC-07", requirement: "Responsive layout across mobile and desktop viewports" },
  { id: "AC-08", requirement: "Unit tests cover all edge cases in Vitest" },
  { id: "AC-09", requirement: "Zero TypeScript or ESLint warnings on CI" },
  { id: "AC-10", requirement: "Component usage documented in implementation notes" },
];

export const EVIDENCE_ARTIFACTS: EvidenceArtifact[] = [
  { title: "PR #128 — feat(ui): add CourseProgress component", subtitle: "Pull request reference · 4 files changed" },
  { title: "Test results — Vitest report", subtitle: "14 tests passed · 100% branch coverage" },
  { title: "course-progress-preview.png", subtitle: "Component screenshot · 68% state" },
  { title: "implementation-notes.md", subtitle: "Accessibility & normalization notes · 3.2 KB" },
];

export const IMPLEMENTATION_CODE = `export function normalizeProgress(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export const CourseProgress: React.FC<CourseProgressProps> = ({
  value, label, size = "md", showPercentage = true,
}) => {
  const progress = normalizeProgress(value);
  return (
    <div
      role="progressbar"
      aria-label={label ?? "Course progress"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      className="progress-track"
    >
      <div className="h-full bg-primary transition-all" style={{ width: \`\${progress}%\` }} />
    </div>
  );
};`;

export const VISIBILITY_OPTIONS: VisibilityOption[] = [
  {
    label: "Private",
    description: "Owner and authorized platform participants.",
    note: "Private evidence — this record is not publicly accessible.",
  },
  {
    label: "Shared",
    description: "Viewers with a valid authorized share link.",
    note: "Shared evidence — only valid share-link viewers can access it. Links are revocable.",
  },
  {
    label: "Public",
    description: "Anyone can access the public-safe record.",
    note: "Public evidence — public-safe projection only; restricted source stays protected.",
  },
];

/** Contribution journey timeline; the issued step carries the live ID. */
export function contributionJourney(evidenceId: string): JourneyStep[] {
  return [
    { label: "Task Claimed (APT-104)", when: "Dec 22, 2026", last: false },
    { label: "Revision 1 Submitted (PR #128)", when: "Dec 22, 2026", last: false },
    { label: "Review Round 1: Feedback", when: "Dec 23, 2026", last: false },
    { label: "Revision 2 Submitted", when: "Dec 24, 2026", last: false },
    { label: "Accepted by Sarah Chen (REV-1042-02)", when: "Dec 24, 2026", last: false },
    { label: `Evidence Record Issued (${evidenceId})`, when: "Dec 24, 2026", last: true },
  ];
}
