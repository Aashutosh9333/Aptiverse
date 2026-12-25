"use client";
import { Card, Field, inputCls } from "../../shared/components/education-ui";
import { INSTITUTION_ROLES } from "../../shared/permissions/institution-roles";
import type { InstitutionRoleId } from "../../shared/types/education.types";
import { useInstitutionStore } from "../store/institution-ui.store";
export function InstitutionRoleEditor() {
  const currentRole = useInstitutionStore((s) => s.currentRole);
  const mode = useInstitutionStore((s) => s.mode);
  const myApiRole = useInstitutionStore((s) => s.myApiRole);
  const setCurrentRole = useInstitutionStore((s) => s.setCurrentRole);
  const role = INSTITUTION_ROLES.find((r) => r.id === currentRole);
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">{mode === "live" ? "Your Institution Role" : "Demo Role Switcher"}</h2>
      <p className="text-sm text-muted">{mode === "live" ? `Assigned by the server${myApiRole ? ` (${myApiRole})` : ""}. Authorization is enforced per institution scope.` : "Preview advisory gating per role. Real authorization is enforced by the server per institution scope."}</p>
      <div className="mt-4 max-w-sm">
        <Field label={mode === "live" ? "Your role" : "Acting role (demo)"}>
          <select value={currentRole} disabled={mode === "live"} onChange={(e) => setCurrentRole(e.target.value as InstitutionRoleId)} className={inputCls}>
            {INSTITUTION_ROLES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </Field>
      </div>
      {role && <p className="mt-3 text-sm text-muted">{role.responsibility} · Scope: <strong className="text-ink">{role.scope}</strong></p>}
    </Card>
  );
}
