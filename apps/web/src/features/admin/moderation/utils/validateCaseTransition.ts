import type { CaseStatus } from "../types/moderationCase.types";
const ALLOWED: Record<CaseStatus, CaseStatus[]> = {
  "Under Review": ["Escalated", "Decision Recorded", "Pending Approval", "Resolved", "Merged"],
  "Escalated": ["Under Review", "Decision Recorded", "Pending Approval", "Resolved", "Merged"],
  "Pending Approval": ["Decision Recorded", "Under Review"],
  "Decision Recorded": ["Resolved", "Reopened"],
  "Resolved": ["Reopened"],
  "Reopened": ["Under Review", "Escalated", "Decision Recorded", "Pending Approval", "Resolved"],
  "Merged": [],
};
export function validateCaseTransition(from: CaseStatus, to: CaseStatus): { ok: boolean; reason?: string } {
  if (from === to) return { ok: true };
  return ALLOWED[from].includes(to)
    ? { ok: true }
    : { ok: false, reason: `A case cannot move from "${from}" to "${to}".` };
}
