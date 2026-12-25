"use client";
import { useState } from "react";
import { Avatar, Btn, DrawerShell, Field, StatusBadge, inputCls } from "../../shared/components/education-ui";
import { INSTITUTION_ROLES, roleName } from "../../shared/permissions/institution-roles";
import type { InstitutionRoleId } from "../../shared/types/education.types";
import { useInstitutionStore } from "../store/institution-ui.store";
export function MembershipDetailDrawer() {
  const id = useInstitutionStore((s) => s.selectedMemberId);
  const member = useInstitutionStore((s) => s.members.find((x) => x.id === id));
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  const updateMemberRole = useInstitutionStore((s) => s.updateMemberRole);
  const showToast = useInstitutionStore((s) => s.showToast);
  const removeMember = useInstitutionStore((s) => s.removeMember);
  const [confirmRemove, setConfirmRemove] = useState(false);
  if (!member) return null;
  return (
    <DrawerShell title="Membership Details" onClose={closeDrawer}>
      <div className="flex items-center gap-3"><Avatar name={member.name} /><div><p className="font-display text-lg font-bold text-ink">{member.name}</p><p className="text-sm text-muted">{member.email}</p></div><StatusBadge status={member.status} /></div>
      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex justify-between border-b border-border pb-2"><dt className="text-muted">Current role</dt><dd className="font-medium text-ink">{roleName(member.roleId)}</dd></div>
        <div className="flex justify-between border-b border-border pb-2"><dt className="text-muted">Scope</dt><dd className="font-medium text-ink">{member.scope}</dd></div>
      </dl>
      <div className="mt-5">
        <Field label="Change role">
          <select value={member.roleId} onChange={(e) => { updateMemberRole(member.id, e.target.value as InstitutionRoleId); showToast(`${member.name} is now ${roleName(e.target.value)}.`); }} className={inputCls}>
            {INSTITUTION_ROLES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </Field>
      </div>
      <div className="mt-6 border-t border-border pt-4">
        {confirmRemove ? (
          <div className="rounded-xl bg-error-soft p-4 text-sm text-ink">
            <p>Remove {member.name} from this institution? They lose access to its cohorts and records. This is audited.</p>
            <div className="mt-3 flex gap-2">
              <Btn onClick={() => setConfirmRemove(false)}>Cancel</Btn>
              <Btn variant="danger" onClick={() => removeMember(member.id)}>Confirm removal</Btn>
            </div>
          </div>
        ) : <Btn variant="danger" onClick={() => setConfirmRemove(true)}>Remove member</Btn>}
      </div>
    </DrawerShell>
  );
}
