export interface CasePermissions {
  canInvestigate: boolean; canDecide: boolean; canApprove: boolean;
  canEnforce: boolean; canSeeInternalNotes: boolean;
}
/** Advisory UI gating only — the server enforces moderator permissions. */
export function resolveCasePermissions(role: string, isAssignee: boolean): CasePermissions {
  const admin = role === "Platform Administrator" || role === "Super Admin";
  const moderator = admin || role === "Moderator";
  return {
    canInvestigate: moderator,
    canDecide: moderator && (isAssignee || admin),
    canApprove: admin && !isAssignee,
    canEnforce: admin,
    canSeeInternalNotes: moderator,
  };
}
