// P12 Evidence Record — shared types for the evidence page.

export type EvidenceVisibility = "Private" | "Shared" | "Public";

export interface VisibilityOption {
  label: EvidenceVisibility;
  description: string;
  /** Owner-facing explanation shown for the selected visibility. */
  note: string;
}

export interface DemonstratedSkill {
  title: string;
  area: string;
  description: string;
  /** Acceptance criteria backing this skill claim, e.g. "AC-01 · AC-03". */
  criteriaRefs: string;
}

export interface TechnicalDecision {
  title: string;
  body: string;
}

export interface EvidenceCriterion {
  id: string;
  requirement: string;
}

export interface EvidenceArtifact {
  title: string;
  subtitle: string;
}

export interface EvidenceMetric {
  label: string;
  value: string;
  sub: string;
}

export interface JourneyStep {
  label: string;
  when: string;
  /** Final step (evidence issued) renders highlighted. */
  last: boolean;
}
