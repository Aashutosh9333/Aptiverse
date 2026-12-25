"use client";
import { useInstitutionStore } from "../../institution-workspace/store/institution-ui.store";
import type { PermissionId } from "../types/education.types";
/** Advisory client-side gating only — the server enforces institution scope and permissions. */
export function useEducationPermission(permission: PermissionId): boolean {
  return useInstitutionStore((s) => (s.matrix[s.currentRole] ?? []).includes(permission));
}
