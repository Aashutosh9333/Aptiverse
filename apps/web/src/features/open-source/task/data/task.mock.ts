import type { ProgressDemoItem, Requirement, SpecRow } from "../types/task.types";

// P09 Task Brief — illustrative APT-104 task content (demo data).
export const taskSteps = ["Discover", "Claim Task", "Implement", "Submit", "Review", "Accepted"];
export const taskTabs = ["Overview", "Requirements", "Acceptance Criteria", "Resources", "Discussion", "Activity"];
export const taskTechTags = ["React", "TypeScript", "Tailwind CSS", "Vitest"];
export const contextPages = [
  "P02 Personal Dashboard", "P03 Course Catalogue", "P04 Learning Roadmap", "P05 Interactive Lesson",
];

export const functionalRequirements: Requirement[] = [
  ["FR-01", "Progress value: Accept a numeric value prop (0–100) and safely clamp out-of-range inputs."],
  ["FR-02", "Completion states: Visually distinguish Not Started (0%), In Progress (1–99%), and Completed (100%) with check indicator."],
  ["FR-03", "Display options: Support optional label, showPercentage, and variant props."],
  ["FR-04", "Component variants: Support size (sm | md | lg) and variant (default | subtle) props."],
  ["FR-05", "Responsive behavior: Fluidly fill parent container width without horizontal overflow on narrow mobile viewports."],
  ["FR-06", "Accessibility: Implement role=\"progressbar\" with aria-valuenow, aria-valuemin, aria-valuemax, and aria-label."],
];

export const acceptanceCriteria = [
  "AC-01: Renders progress bar track and filled indicator proportional to value.",
  "AC-02: Clamps values below 0 to 0% and values above 100 to 100%.",
  "AC-03: Displays optional label above the progress track when provided.",
  "AC-04: Displays formatted percentage text when showPercentage is true.",
  "AC-05: Applies distinct completed styling and check icon when value reaches 100%.",
  "AC-06: Supports sm, md, and lg height variants.",
  "AC-07: Includes role=\"progressbar\" and all required aria-value attributes.",
  "AC-08: Merges custom className cleanly with default root classes.",
  "AC-09: Unit tests pass for all variants, clamping edge cases, and ARIA attributes.",
  "AC-10: TypeScript typecheck and ESLint pass with zero warnings or errors.",
];

export const techStackRows: SpecRow[] = [
  ["React", "React 19+ functional component with forwardRef support"],
  ["TypeScript", "Strict mode enabled; exported CourseProgressProps interface"],
  ["Tailwind CSS", "Utility classes using Aptiverse design tokens; no inline style objects"],
  ["Testing", "Vitest + React Testing Library; ≥ 90% branch coverage"],
  ["Accessibility", "WCAG 2.1 AA contrast & ARIA progressbar semantics"],
];

export const testingRows: SpecRow[] = [
  ["Value Clamping", "Negative values, 0, 50, 100, and >100"],
  ["Visual States", "Label rendering, percentage toggle, completed check state"],
  ["Accessibility", "ARIA role, valuenow, valuemin, valuemax attributes"],
];

export const progressDemos: ProgressDemoItem[] = [
  { label: "Not Started", value: 0 },
  { label: "JavaScript Mastery", value: 68 },
  { label: "PostgreSQL Fundamentals", value: 42 },
  { label: "HTML Foundations", value: 100 },
];

export const implementationGuidelines = [
  "Claim the task and create branch feat/APT-104-course-progress.",
  "Scaffold component files under packages/ui.",
  "Implement clamping helper and accessible ARIA markup.",
  "Add size variants and 100% completion state styling.",
  "Write comprehensive Vitest unit tests.",
  "Run lint, typecheck, and test suite before opening PR.",
];

export const requiredSkills = [
  "React Fundamentals", "TypeScript Interfaces", "Tailwind CSS", "Git & GitHub", "Unit Testing", "Web Accessibility",
];

export const helpfulResources = [
  "React — Passing Props to a Component", "TypeScript — Object Types", "MDN — ARIA progressbar role", "Vitest — Getting Started",
];

export const repositoryActions = ["Open Repository", "Contribution Guidelines", "Copy Repository Link"];

export const suggestedFileStructure = `packages/ui/src/components/course-progress/
├── CourseProgress.tsx
├── CourseProgress.test.tsx
└── index.ts`;

export const qualityChecks = `pnpm install
pnpm dev
pnpm lint
pnpm typecheck
pnpm test`;

export const apiCode = `export interface CourseProgressProps {
  value: number;
  label?: string;
  size?: "sm" | "md" | "lg";
  showPercentage?: boolean;
  className?: string;
}

// Example usage
<CourseProgress
  value={68}
  label="JavaScript Mastery"
  size="md"
  showPercentage
/>`;
