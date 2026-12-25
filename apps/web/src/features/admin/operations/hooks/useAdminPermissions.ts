"use client";
import { useMemo } from "react";
import { useOperationsStore } from "../store/operations-ui.store";
import { resolveAdminPermissions } from "../utils/resolveAdminPermissions";

/** Advisory gating from the server actor + matrix; API enforces RBAC. */
export function useAdminPermissions() {
  const actor = useOperationsStore((s) => s.actor);
  const matrix = useOperationsStore((s) => s.matrix);
  const roles = useOperationsStore((s) => s.roles);
  const hasPerm = useOperationsStore((s) => s.hasPerm);
  return useMemo(() => ({
    actor,
    role: roles.find((r) => actor?.roles.includes(r.key)),
    hasPerm,
    ...resolveAdminPermissions(actor?.roles ?? [], matrix),
  }), [actor, matrix, roles, hasPerm]);
}
