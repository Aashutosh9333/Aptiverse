"use client";
// Bridge between Zustand store actions (which fire API mutations from
// existing dialogs/drawers) and TanStack Query invalidation. The sync
// hooks register the QueryClient-backed invalidator on mount; store
// actions call invalidateInstitution/Cohort after a successful mutation
// so server state refetches. No optimistic updates for grades/members.
type Invalidator = (scope: "institution" | "cohort", id: string) => void;
let invalidator: Invalidator | null = null;

export function registerEducationInvalidator(fn: Invalidator | null): void {
  invalidator = fn;
}
export function invalidateInstitution(orgId: string): void {
  invalidator?.("institution", orgId);
}
export function invalidateCohort(cohortId: string): void {
  invalidator?.("cohort", cohortId);
}
