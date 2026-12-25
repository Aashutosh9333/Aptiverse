import type { RubricCriterion } from "../types/revision.types";

/** Pure P11 progress helpers over real rubric criteria. */
export function countPassedCriteria(criteria: RubricCriterion[]): number {
  return criteria.filter((c) => c.required && c.result?.passed).length;
}
export function countEvaluatedCriteria(criteria: RubricCriterion[]): number {
  return criteria.filter((c) => c.required && c.result !== null).length;
}
export function canAcceptContribution(
  criteria: RubricCriterion[],
  blockingOpen: number,
): boolean {
  const required = criteria.filter((c) => c.required);
  return (
    required.length > 0 &&
    required.every((c) => c.result?.passed) &&
    blockingOpen === 0
  );
}
