"use client";
import { Card } from "../../shared/components/education-ui";
import { useInstitutionPermissions } from "../hooks/useInstitutionPermissions";
export function PermissionMatrix() {
  const { roles, permissions, matrix, togglePermission } = useInstitutionPermissions();
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Permission Matrix — 11 Institution Roles</h2>
      <p className="text-sm text-muted">Institution roles are separate from platform administrator roles. The server enforces scope and permissions; in the live workspace this matrix is read-only.</p>
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-[900px] text-left text-xs">
          <thead><tr><th className="border-b border-border bg-surface-subtle px-2 py-2 font-semibold text-muted">Permission</th>
            {roles.map((r) => <th key={r.id} className="border-b border-border bg-surface-subtle px-2 py-2 font-semibold text-muted" title={`${r.responsibility} · Scope: ${r.scope}`}>{r.name.replace("Institution ", "")}</th>)}</tr></thead>
          <tbody>
            {permissions.map((p) => (
              <tr key={p.id}>
                <td className="border-b border-border px-2 py-2 font-medium text-ink">{p.label}</td>
                {roles.map((r) => {
                  const on = (matrix[r.id] ?? []).includes(p.id);
                  return (
                    <td key={r.id} className="border-b border-border px-2 py-2 text-center">
                      <button aria-pressed={on} aria-label={`${p.label} for ${r.name}: ${on ? "allowed" : "denied"}`} onClick={() => togglePermission(r.id, p.id)}
                        className={`h-6 w-6 rounded-md text-xs font-bold ${on ? "bg-success-soft text-success-strong" : "bg-surface-subtle text-muted"}`}>{on ? "✓" : "—"}</button>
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
