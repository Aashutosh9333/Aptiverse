"use client";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Avatar, Btn, Card, DialogShell, Field, StatusBadge, TableWrap, inputCls, tdCls, thCls } from "../../shared/components/education-ui";
import { INSTITUTION_ROLES, roleName } from "../../shared/permissions/institution-roles";
import type { InstitutionRoleId } from "../../shared/types/education.types";
import { inviteSchema, parseEmailList } from "../../shared/validation/education.schema";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useEducationPermission } from "../../shared/hooks/useEducationPermission";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
import { InstitutionRoleEditor } from "./InstitutionRoleEditor";
import { PermissionMatrix } from "./PermissionMatrix";
import { InvitationsPanel } from "../components/LiveInstitutionPanels";

export function InviteMembersDialog() {
  const closeDialog = useInstitutionStore((s) => s.closeDialog);
  const addMembers = useInstitutionStore((s) => s.addMembers);
  const showToast = useInstitutionStore((s) => s.showToast);
  const [emails, setEmails] = useState(""); const [roleId, setRoleId] = useState<InstitutionRoleId>("instructor");
  const [error, setError] = useState<string | undefined>();
  const submit = () => {
    const parsed = inviteSchema.safeParse({ emails, role: roleId });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    const { valid, invalid } = parseEmailList(emails);
    if (valid.length === 0) { setError("No valid email addresses found."); return; }
    addMembers(valid.map((email) => ({ id: nextId("mem"), name: email.split("@")[0].replace(/[._]/g, " "), email, roleId, scope: INSTITUTION_ROLES.find((r) => r.id === roleId)?.scope ?? "Institution", status: "Invited" as const })));
    showToast(`${valid.length} member invitation(s) created as ${roleName(roleId)}${invalid.length ? `; ${invalid.length} invalid skipped` : ""}.`);
    closeDialog();
  };
  return (
    <DialogShell title="Invite Members" onClose={closeDialog}>
      <div className="space-y-4">
        <Field label="Email addresses" error={error}><textarea value={emails} onChange={(e) => setEmails(e.target.value)} rows={3} className={inputCls} placeholder="member@college.edu" /></Field>
        <Field label="Institution role"><select value={roleId} onChange={(e) => setRoleId(e.target.value as InstitutionRoleId)} className={inputCls}>{INSTITUTION_ROLES.map((r) => <option key={r.id} value={r.id}>{r.name} — {r.scope}</option>)}</select></Field>
        <div className="flex justify-end gap-2"><Btn onClick={closeDialog}>Cancel</Btn><Btn variant="primary" onClick={submit}>Send invitations</Btn></div>
      </div>
    </DialogShell>
  );
}

export function InstitutionMembers() {
  const members = useInstitutionStore((s) => s.members);
  const openDialog = useInstitutionStore((s) => s.openDialog);
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  const canManageMembers = useEducationPermission("members.manage");
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Members & Permissions" subtitle="Institution memberships and role-scoped permissions, separate from platform administration.">
        <Btn variant="primary" disabled={!canManageMembers} title={canManageMembers ? undefined : "Your role cannot manage members"} onClick={() => openDialog("invite-members")}><UserPlus className="h-4 w-4" />Invite Members</Btn>
      </InstitutionPageHeader>
      <Card>
        <TableWrap>
          <thead><tr>{["Member", "Role", "Scope", "Status", ""].map((h, i) => <th key={i} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td className={tdCls}><span className="flex items-center gap-2.5"><Avatar name={m.name} size="sm" /><span><span className="block font-medium">{m.name}</span><span className="block text-xs text-muted">{m.email}</span></span></span></td>
                <td className={tdCls}>{roleName(m.roleId)}</td><td className={tdCls}>{m.scope}</td>
                <td className={tdCls}><StatusBadge status={m.status} /></td>
                <td className={tdCls}><button onClick={() => openDrawer("member-detail", m.id)} className="font-medium text-primary hover:underline">Manage</button></td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Card>
      <InvitationsPanel />
      <InstitutionRoleEditor />
      <PermissionMatrix />
    </div>
  );
}
