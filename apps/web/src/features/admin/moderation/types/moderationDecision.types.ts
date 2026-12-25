export type ModerationAction =
  | "No Action" | "Request Information" | "Educational Guidance" | "Request Correction"
  | "Warning" | "Restrict Visibility" | "Remove Content" | "Pause Job Listing"
  | "Temporary Account Restriction" | "Account Suspension" | "Escalation" | "Decision Reversal";
export interface ModerationDecision {
  id: string; action: ModerationAction; findings: string; rationale: string;
  policyCodes: string[]; recordedBy: string; recordedAt: string;
  approvalStatus: "Not Required" | "Pending Approval" | "Approved" | "Rejected";
  approver?: string;
  approvalId?: string | null;
}
export interface EnforcementAction {
  id: string; action: ModerationAction; target: string; scope: string;
  durationDays?: number; status: "Active" | "Reversed" | "Expired";
  appliedAt: string; appliedBy: string; reversedAt?: string; reversalReason?: string;
}
export const HIGH_IMPACT_ACTIONS: ModerationAction[] = [
  "Remove Content", "Pause Job Listing", "Temporary Account Restriction", "Account Suspension",
];
