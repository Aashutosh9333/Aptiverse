"use client";
// Live-only P37 panels for contract surfaces that have no dedicated
// design slot yet: programs, terms, institution resources, audit log,
// verification, and pending invitations. Rendered inside existing views
// (Departments / Settings / Members) preserving the P37 layout; hidden
// in the guest demo preview.
import { useState } from "react";
import { Btn, Card, EmptyState, Field, StatusBadge, TableWrap, inputCls, tdCls, thCls } from "../../shared/components/education-ui";
import { institutionsApi, type Dto } from "../../shared/services/institutions.api";
import { fmtDate, str, timeAgo } from "../../shared/services/institutions.adapters";
import { useEducationMutation } from "../../shared/hooks/useInstitutions";
import { useInstitutionStore } from "../store/institution-ui.store";

function useLive() {
  const mode = useInstitutionStore((s) => s.mode);
  const orgId = useInstitutionStore((s) => s.orgId);
  const showToast = useInstitutionStore((s) => s.showToast);
  return { live: mode === "live", orgId, showToast };
}
const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please retry.");

export function ProgramsTermsPanel() {
  const { live, orgId, showToast } = useLive();
  const programs = useInstitutionStore((s) => s.programs);
  const terms = useInstitutionStore((s) => s.terms);
  const departments = useInstitutionStore((s) => s.departments);
  const [programName, setProgramName] = useState("");
  const [programDept, setProgramDept] = useState("");
  const [termName, setTermName] = useState("");
  const [termStart, setTermStart] = useState("");
  const [termEnd, setTermEnd] = useState("");
  const createProgram = useEducationMutation(
    () => institutionsApi.createProgram(orgId, { name: programName.trim(), ...(programDept ? { departmentId: programDept } : {}) }),
    { orgId },
  );
  const deleteProgram = useEducationMutation((id: string) => institutionsApi.deleteProgram(orgId, id), { orgId });
  const createTerm = useEducationMutation(
    () => institutionsApi.createTerm(orgId, {
      name: termName.trim(),
      startsAt: new Date(termStart).toISOString(),
      endsAt: new Date(termEnd).toISOString(),
    }),
    { orgId },
  );
  const deleteTerm = useEducationMutation((id: string) => institutionsApi.deleteTerm(orgId, id), { orgId });
  if (!live) return null;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <h2 className="font-display text-lg font-bold text-ink">Programs</h2>
        {programs.length === 0
          ? <p className="mt-2 text-sm text-muted">No programs yet. Create one to group cohorts by curriculum.</p>
          : <ul className="mt-3 divide-y divide-border">{programs.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="font-medium text-ink">{str(p.name, "Program")}{p.code ? <span className="text-muted"> · {str(p.code)}</span> : null}</span>
              <span className="flex items-center gap-2">
                {p.status ? <StatusBadge status={str(p.status)} /> : null}
                <button className="font-medium text-error-strong hover:underline" onClick={() => deleteProgram.mutate(p.id, { onError: (e) => showToast(errMsg(e)) })}>Delete</button>
              </span>
            </li>))}</ul>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="New program name"><input className={inputCls} value={programName} onChange={(e) => setProgramName(e.target.value)} /></Field>
          <Field label="Department"><select className={inputCls} value={programDept} onChange={(e) => setProgramDept(e.target.value)}>
            <option value="">No department</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select></Field>
        </div>
        <Btn variant="primary" className="mt-3" disabled={programName.trim().length < 2 || createProgram.isPending}
          onClick={() => createProgram.mutate(undefined, { onSuccess: () => { setProgramName(""); showToast("Program created."); }, onError: (e) => showToast(errMsg(e)) })}>
          Create program</Btn>
      </Card>
      <Card>
        <h2 className="font-display text-lg font-bold text-ink">Academic Terms</h2>
        {terms.length === 0
          ? <p className="mt-2 text-sm text-muted">No terms yet. Add the current semester or academic year.</p>
          : <ul className="mt-3 divide-y divide-border">{terms.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="font-medium text-ink">{str(t.name, "Term")}<span className="text-muted"> · {fmtDate(str(t.startsAt) || undefined)} – {fmtDate(str(t.endsAt) || undefined)}</span></span>
              <span className="flex items-center gap-2">
                {t.status ? <StatusBadge status={str(t.status)} /> : null}
                <button className="font-medium text-error-strong hover:underline" onClick={() => deleteTerm.mutate(t.id, { onError: (e) => showToast(errMsg(e)) })}>Delete</button>
              </span>
            </li>))}</ul>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="New term name"><input className={inputCls} value={termName} onChange={(e) => setTermName(e.target.value)} placeholder="Semester 1" /></Field>
          <Field label="Starts"><input type="date" className={inputCls} value={termStart} onChange={(e) => setTermStart(e.target.value)} /></Field>
          <Field label="Ends"><input type="date" className={inputCls} value={termEnd} onChange={(e) => setTermEnd(e.target.value)} /></Field>
        </div>
        <Btn variant="primary" className="mt-3" disabled={termName.trim().length < 2 || !termStart || !termEnd || createTerm.isPending}
          onClick={() => createTerm.mutate(undefined, { onSuccess: () => { setTermName(""); showToast("Term created."); }, onError: (e) => showToast(errMsg(e)) })}>
          Create term</Btn>
      </Card>
    </div>
  );
}

export function ResourcesPanel() {
  const { live, orgId, showToast } = useLive();
  const resources = useInstitutionStore((s) => s.resources);
  const [url, setUrl] = useState("");
  const create = useEducationMutation(
    () => institutionsApi.createInstitutionResource(orgId, { resourceId: url.trim() }),
    { orgId },
  );
  const remove = useEducationMutation((id: string) => institutionsApi.deleteInstitutionResource(orgId, id), { orgId });
  if (!live) return null;
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Institution Resources</h2>
      <p className="text-sm text-muted">Shared links and documents for all institution members.</p>
      {resources.length === 0
        ? <p className="mt-3 text-sm text-muted">No resources shared yet.</p>
        : <ul className="mt-3 divide-y divide-border">{resources.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
            <span className="font-medium text-ink">{str((r.resource as Dto | undefined)?.title) || str(r.title) || str(r.name, "Resource")}
              {(r.resource as Dto | undefined)?.url || r.url ? <> · <a className="text-primary hover:underline" href={str((r.resource as Dto | undefined)?.url ?? r.url)} target="_blank" rel="noreferrer">{str((r.resource as Dto | undefined)?.url ?? r.url)}</a></> : null}</span>
            <button className="font-medium text-error-strong hover:underline" onClick={() => remove.mutate(r.id, { onError: (e) => showToast(errMsg(e)) })}>Remove</button>
          </li>))}</ul>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Catalogue resource ID"><input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="ID from the resource catalogue" /></Field>
        
      </div>
      <Btn variant="primary" className="mt-3" disabled={!url.trim() || create.isPending}
        onClick={() => create.mutate(undefined, { onSuccess: () => { setUrl(""); showToast("Resource added."); }, onError: (e) => showToast(errMsg(e)) })}>
        Add resource</Btn>
    </Card>
  );
}

export function VerificationPanel() {
  const { live, orgId, showToast } = useLive();
  const verification = useInstitutionStore((s) => s.verification);
  const [confirm, setConfirm] = useState(false);
  const request = useEducationMutation(() => institutionsApi.requestVerification(orgId, {}), { orgId });
  if (!live) return null;
  const status = str(verification?.status, "Not requested");
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Institution Verification</h2>
      <p className="mt-1 text-sm text-muted">Current status: <StatusBadge status={status} /></p>
      {confirm ? (
        <div className="mt-4 rounded-xl bg-surface-subtle p-4 text-sm text-ink">
          <p>Request verification for this institution? An Aptiverse reviewer will check the institution details you have provided.</p>
          <div className="mt-3 flex gap-2">
            <Btn onClick={() => setConfirm(false)}>Cancel</Btn>
            <Btn variant="primary" disabled={request.isPending}
              onClick={() => request.mutate(undefined, { onSuccess: () => { setConfirm(false); showToast("Verification requested."); }, onError: (e) => showToast(errMsg(e)) })}>
              Confirm request</Btn>
          </div>
        </div>
      ) : (
        <Btn className="mt-4" onClick={() => setConfirm(true)}>Request verification</Btn>
      )}
    </Card>
  );
}

export function AuditPanel() {
  const { live } = useLive();
  const audit = useInstitutionStore((s) => s.audit);
  if (!live) return null;
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Audit Log</h2>
      {audit.length === 0
        ? <p className="mt-2 text-sm text-muted">No audit entries visible for your role yet.</p>
        : <TableWrap>
          <thead><tr>{["When", "Actor", "Action", "Entity"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>{audit.slice(0, 25).map((a) => (
            <tr key={a.id}>
              <td className={tdCls}>{fmtDate(str(a.createdAt) || undefined)}<span className="block text-xs text-muted">{timeAgo(str(a.createdAt) || undefined)}</span></td>
              <td className={tdCls}>{str(a.actorName) || str(a.actorRole, "—")}</td>
              <td className={tdCls}>{str(a.action, "—")}</td>
              <td className={tdCls}>{[str(a.entityType), str(a.entityId)].filter(Boolean).join(" · ") || "—"}</td>
            </tr>))}</tbody>
        </TableWrap>}
    </Card>
  );
}

export function InvitationsPanel() {
  const { live } = useLive();
  const invitations = useInstitutionStore((s) => s.invitations);
  if (!live) return null;
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Invitations</h2>
      {invitations.length === 0
        ? <EmptyState title="No invitations" detail="Invitations you send to members, instructors and students appear here until accepted." />
        : <TableWrap>
          <thead><tr>{["Email", "Role", "Status", "Sent", "Expires"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>{invitations.map((i) => (
            <tr key={i.id}>
              <td className={tdCls}>{str(i.email, "—")}</td>
              <td className={tdCls}>{str(i.role, "—")}</td>
              <td className={tdCls}><StatusBadge status={str(i.status, "Pending")} /></td>
              <td className={tdCls}>{fmtDate(str(i.createdAt) || undefined)}</td>
              <td className={tdCls}>{fmtDate(str(i.expiresAt) || undefined)}</td>
            </tr>))}</tbody>
        </TableWrap>}
    </Card>
  );
}
