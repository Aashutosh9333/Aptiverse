import type { QualityCheck } from "../types/curriculum.types";
import type { Readiness } from "../types/publishing.types";
/** Publishing needs every check green — human approval included. Submitting
 * for review is allowed once structural checks pass. */
export function calculateReadiness(checks: QualityCheck[]): Readiness {
  const passed = checks.filter((c) => c.passed).length;
  const structural = checks.filter((c) => !c.id.includes("approval") && !c.id.includes("accessibility"));
  return {
    passed, total: checks.length,
    percent: checks.length ? Math.round((passed / checks.length) * 100) : 0,
    canSubmit: structural.every((c) => c.passed),
    canPublish: passed === checks.length,
  };
}
