"use client";
import { INSTITUTION_ROLES, PERMISSIONS } from "../../shared/permissions/institution-roles";
import { useInstitutionStore } from "../store/institution-ui.store";
export function useInstitutionPermissions() { const matrix = useInstitutionStore((s) => s.matrix); const currentRole = useInstitutionStore((s) => s.currentRole); const togglePermission = useInstitutionStore((s) => s.togglePermission); return { roles: INSTITUTION_ROLES, permissions: PERMISSIONS, matrix, currentRole, togglePermission, can: (p: (typeof PERMISSIONS)[number]["id"]) => (matrix[currentRole] ?? []).includes(p) }; }
