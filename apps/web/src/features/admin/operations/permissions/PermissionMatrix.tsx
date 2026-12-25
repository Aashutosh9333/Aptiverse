"use client";
import { Badge, Card } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import { CAPABILITIES, type PermissionLevel } from "../types/permissions.types";

const SYSTEM_ORDER = ["SUPER_ADMIN", "PLATFORM_ADMIN", "MODERATOR", "SUPPORT_AGENT", "AUDITOR"];
const TONE: Record<PermissionLevel, "success" | "warning" | "muted" | "purple" | "pill"> = {
  Full: "success", Approval: "purple", Authorized: "pill",
  Limited: "warning", Read: "muted", None: "muted",
};

/** Authoritative 5x13 matrix from the server. System-role levels are fixed;
 *  custom roles are managed below. The API enforces every cell. */
export function PermissionMatrix() {
  const roles = useOperationsStore((s) => s.roles);
  const matrix = useOperationsStore((s) => s.matrix);
  const systemRoles = SYSTEM_ORDER
    .map((key) => roles.find((r) => r.key === key))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));
  return (
    <Card title="Permission Matrix"
      desc="Authoritative server matrix. Limited = scoped subset, Authorized = assigned appeals only, Approval = dual control, Read = view-only.">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
              <th className="px-3 py-2 font-semibold">Capability</th>
              {systemRoles.map((r) => <th key={r.id} className="px-3 py-2 font-semibold">{r.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {CAPABILITIES.map((cap) => (
              <tr key={cap} className="border-b border-border/60 last:border-0">
                <td className="px-3 py-2 font-medium text-ink">{cap}</td>
                {systemRoles.map((r) => {
                  const level = matrix[r.key]?.[cap] ?? "None";
                  return (
                    <td key={r.id} className="px-2 py-1.5">
                      {level === "None"
                        ? <span className="text-muted" aria-label={`${r.name} ${cap}: no access`}>—</span>
                        : <Badge tone={TONE[level]}>{level}</Badge>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
