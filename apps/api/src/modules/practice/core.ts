// B16 practice core: pure domain rules (no DB, no execution).
// Type registry, versioned rubrics with configurable weights,
// deterministic automated scoring, output comparison, outcome mapping.
//
// Honesty rules:
// - Simulated/example results are illustrative only; actual results
//   come from the isolated execution provider or are unavailable.
// - Infrastructure failure is SYSTEM_ERROR, never a wrong answer.
// - Scores are practice feedback, never employment probability,
//   auto-rejection, or verified evidence by themselves.
export const CATEGORIES = [
  "CODING", "DSA", "FRONTEND", "BACKEND", "DATABASE", "SYSTEM_DESIGN",
  "TECHNICAL", "BEHAVIORAL", "HR", "MOCK",
] as const;
export type Category = (typeof CATEGORIES)[number];
export const DELIVERY_MODES = [
  "SELF", "TIMED", "HUMAN", "PEER", "AI", "INSTITUTION", "RECRUITMENT",
] as const;
export const SESSION_STATUSES = [
  "CREATED", "READY", "IN_PROGRESS", "PAUSED", "SUBMITTED", "EVALUATING",
  "COMPLETED", "CANCELLED", "EXPIRED", "EVALUATION_FAILED",
] as const;
export const OUTCOMES = [
  "ACCEPTED", "WRONG_ANSWER", "COMPILE_ERROR", "RUNTIME_ERROR",
  "TIME_LIMIT_EXCEEDED", "MEMORY_LIMIT_EXCEEDED", "OUTPUT_LIMIT_EXCEEDED",
  "CANCELLED", "SYSTEM_ERROR",
] as const;

export const LANGUAGES = [
  { id: "javascript", name: "JavaScript", monaco: "javascript", priority: 1 },
  { id: "typescript", name: "TypeScript", monaco: "typescript", priority: 1 },
  { id: "python", name: "Python", monaco: "python", priority: 1 },
  { id: "java", name: "Java", monaco: "java", priority: 2 },
  { id: "c", name: "C", monaco: "c", priority: 2 },
  { id: "cpp", name: "C++", monaco: "cpp", priority: 2 },
  { id: "go", name: "Go", monaco: "go", priority: 3 },
  { id: "rust", name: "Rust", monaco: "rust", priority: 3 },
  { id: "csharp", name: "C#", monaco: "csharp", priority: 3 },
] as const;

export interface RubricCriterion {
  key: string; label: string; weight: number; evaluator: string;
  guidance: string;
}
export interface Rubric {
  key: string; version: number; criteria: RubricCriterion[];
}
const crit = (
  key: string, label: string, weight: number, evaluator: string, guidance: string,
): RubricCriterion => ({ key, label, weight, evaluator, guidance });

/** Configurable, versioned rubrics. Subjective criteria name their
 *  evaluator (human/peer/self/AI-B17) and stay ungraded until that
 *  evaluator acts — ungraded is never scored as incorrect. */
export const RUBRICS: Record<string, Rubric> = {
  coding: {
    key: "coding", version: 1,
    criteria: [
      crit("technical", "Technical correctness", 60, "automated", "Hidden + visible test outcomes from the isolated provider."),
      crit("problem-solving", "Problem solving", 15, "human", "Approach, edge cases, decomposition."),
      crit("efficiency", "Efficiency", 15, "human", "Time/space complexity discussion vs measured runtime."),
      crit("readability", "Code readability", 10, "human", "Naming, structure, comments."),
    ],
  },
  "system-design": {
    key: "system-design", version: 1,
    criteria: [
      crit("technical", "Technical depth", 25, "human", "Components, data model, APIs."),
      crit("problem-solving", "Problem solving", 20, "human", "Requirements, capacity estimates."),
      crit("efficiency", "Efficiency & scalability", 20, "human", "Caching, partitioning, bottlenecks."),
      crit("architecture", "Architecture & trade-offs", 25, "human", "Reliability, security, trade-off reasoning."),
      crit("communication", "Communication", 10, "human", "Clarity of explanation."),
    ],
  },
  behavioral: {
    key: "behavioral", version: 1,
    criteria: [
      crit("problem-solving", "Problem framing", 15, "human", "Situation and task clarity."),
      crit("relevance", "Relevance", 25, "human", "Answer addresses the question with a real example."),
      crit("star", "STAR structure", 30, "human", "Situation, Task, Action, Result completeness."),
      crit("communication", "Communication", 20, "human", "Concise, structured delivery."),
      crit("reflection", "Reflection", 10, "human", "Learnings and what would change."),
    ],
  },
  technical: {
    key: "technical", version: 1,
    criteria: [
      crit("technical", "Technical accuracy", 60, "automated-or-human", "MCQ/exact automated; long answers human-graded."),
      crit("problem-solving", "Reasoning", 25, "human", "Explanation quality; keyword presence alone is not semantic correctness."),
      crit("communication", "Communication", 15, "human", "Clarity and structure."),
    ],
  },
};
export function rubricForCategory(category: string): Rubric {
  if (category === "CODING" || category === "DSA") return RUBRICS.coding;
  if (category === "SYSTEM_DESIGN") return RUBRICS["system-design"];
  if (category === "BEHAVIORAL" || category === "HR") return RUBRICS.behavioral;
  return RUBRICS.technical;
}
/** Weighted score over GRADED criteria only; coverage discloses how
 *  much of the rubric was actually evaluated. Example (illustrative,
 *  not hiring): SD 85/75/65/80/90 -> contributions
 *  21.25/15/13/20/9, total 78.25 at full coverage. */
export function scoreRubric(
  rubric: Rubric,
  scores: Record<string, number | null | undefined>,
) {
  const criteria = rubric.criteria.map((c) => {
    const raw = scores[c.key];
    const graded = raw !== null && raw !== undefined && Number.isFinite(raw);
    const score = graded ? Math.max(0, Math.min(100, raw)) : null;
    return {
      ...c, score,
      contribution: score === null ? null : Math.round(score * c.weight) / 100,
    };
  });
  const gradedWeight = criteria
    .filter((c) => c.score !== null)
    .reduce((a, c) => a + c.weight, 0);
  const totalWeight = rubric.criteria.reduce((a, c) => a + c.weight, 0);
  const score = gradedWeight === 0 ? null
    : Math.round(
        (criteria.reduce((a, c) => a + (c.contribution ?? 0), 0) / gradedWeight) * 10000,
      ) / 100;
  return {
    rubricKey: rubric.key, rubricVersion: rubric.version,
    score, coverage: Math.round((gradedWeight / totalWeight) * 100) / 100,
    criteria,
    note: "Practice feedback only — not an employment probability, hiring decision, or verified evidence.",
  };
}

/** Safe output normalization: trim trailing whitespace per line and
 *  final newline; exact otherwise (deterministic IO problems). */
export function normalizeOutput(s: string): string {
  return s.replace(/\r\n/g, "\n").split("\n")
    .map((l) => l.replace(/\s+$/g, "")).join("\n").replace(/\n+$/g, "");
}
export function outputsMatch(actual: string, expected: string): boolean {
  return normalizeOutput(actual) === normalizeOutput(expected);
}

export function sanitizeOutput(s: string, maxBytes = 65536): string {
  const buf = Buffer.from(s ?? "", "utf8");
  if (buf.length <= maxBytes) return s ?? "";
  return buf.subarray(0, maxBytes).toString("utf8") + "\n[output truncated]";
}

/** Map provider status text to canonical outcome. Unknown/infra
 *  statuses are SYSTEM_ERROR, never WRONG_ANSWER. */
export function mapOutcome(providerStatus: string): string {
  const s = providerStatus.toLowerCase();
  if (s.includes("accept")) return "ACCEPTED";
  if (s.includes("wrong")) return "WRONG_ANSWER";
  if (s.includes("compil")) return "COMPILE_ERROR";
  if (s.includes("time limit") || s.includes("timeout") || s.includes("tle")) return "TIME_LIMIT_EXCEEDED";
  if (s.includes("memory")) return "MEMORY_LIMIT_EXCEEDED";
  if (s.includes("output limit")) return "OUTPUT_LIMIT_EXCEEDED";
  if (s.includes("runtime") || s.includes("segmentation") || s.includes("exception")) return "RUNTIME_ERROR";
  if (s.includes("cancel")) return "CANCELLED";
  return "SYSTEM_ERROR";
}

export const TYPE_REGISTRY = CATEGORIES.map((category) => ({
  category,
  deliveryModes: category === "MOCK"
    ? ["SELF", "TIMED", "HUMAN", "PEER", "INSTITUTION", "RECRUITMENT"]
    : ["SELF", "TIMED", "HUMAN", "PEER", "INSTITUTION", "RECRUITMENT"],
  aiAvailable: false,
  note: "AI delivery arrives with B17 (skipped for now); voice/video unavailable. Self/timed/human/peer modes are real.",
}));
