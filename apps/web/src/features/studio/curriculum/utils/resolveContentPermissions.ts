export type StudioRole = "Curriculum Manager" | "Instructor" | "Reviewer" | "Viewer";
export interface ContentPermissions { canEdit: boolean; canReview: boolean; canPublish: boolean; canArchive: boolean }
/** Advisory UI gating only — the backend enforces role permissions. */
export function resolveContentPermissions(role: StudioRole): ContentPermissions {
  return {
    canEdit: role === "Curriculum Manager" || role === "Instructor",
    canReview: role === "Curriculum Manager" || role === "Reviewer",
    canPublish: role === "Curriculum Manager",
    canArchive: role === "Curriculum Manager",
  };
}
