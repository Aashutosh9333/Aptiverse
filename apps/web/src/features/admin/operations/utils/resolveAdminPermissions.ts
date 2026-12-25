import type { PermissionMatrix } from "../types/admin.types";
import { permissionRank, type Capability, type PermissionLevel } from "../types/permissions.types";

/** Advisory UI gating only. Real authorization is enforced server-side. */
export function resolveAdminPermissions(roles: string[], matrix: PermissionMatrix) {
  const level = (cap: Capability): PermissionLevel => {
    let best: PermissionLevel = "None";
    for (const role of roles) {
      const l = matrix[role]?.[cap] ?? "None";
      if (permissionRank(l) > permissionRank(best)) best = l;
    }
    return best;
  };
  return {
    level,
    canView: (cap: Capability) => permissionRank(level(cap)) > 0,
    canManage: (cap: Capability) => permissionRank(level(cap)) >= 3,
    canFull: (cap: Capability) => level(cap) === "Full",
  };
}
export type AdminPermissions = ReturnType<typeof resolveAdminPermissions>;
