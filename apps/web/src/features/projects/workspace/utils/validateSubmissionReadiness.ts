import type { SubmissionCheck, SubmissionReadiness } from "../types/workspace.types";

export function validateSubmissionReadiness(checks: SubmissionCheck[]): SubmissionReadiness {
  const missing = checks.filter((c) => !c.done).map((c) => c.label);
  return {
    ready: missing.length === 0,
    passed: checks.length - missing.length,
    total: checks.length,
    missing,
  };
}
