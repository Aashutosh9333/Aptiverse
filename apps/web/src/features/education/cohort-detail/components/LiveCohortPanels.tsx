"use client";
// Live-only P38 panels for contract surfaces without a dedicated tab:
// attendance sessions/records, completion eligibility/issuing, cohort
// resources, and the cohort conversation entry point. Mounted inside
// existing tabs (Overview/Settings/Student view) preserving P38 layout;
// hidden in the guest demo preview. Students only ever see their own
// attendance (server-filtered) and have no marking controls.
import { useMemo, useState } from "react";
import { Btn, Card, EmptyState, Field, SectionTitle, StatusBadge, inputCls } from "./cohort-ui";
import { institutionsApi, type Dto } from "../../shared/services/institutions.api";
import { fmtDate, num, str } from "../../shared/services/institutions.adapters";
import { useEducationMutation } from "../../shared/hooks/useInstitutions";
import { useCohortStore } from "../store/cohort-ui.store";
import { useCohortPermissions } from "../hooks/useCohortPermissions";

const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please retry.");

function useLiveCohort() {
  const mode = useCohortStore((s) => s.mode);
  const cohortId = useCohortStore((s) => s.cohortId);
  const notify = useCohortStore((s) => s.notify);
  const { canManage } = useCohortPermissions();
  return { live: mode === "live", cohortId, notify, canManage };
}

export function AttendancePanel() {
  const { live, cohortId, notify, canManage } = useLiveCohort();
  const sessions = useCohortStore((s) => s.attendanceSessions);
  const summary = useCohortStore((s) => s.attendanceSummary);
  const students = useCohortStore((s) => s.students);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [present, setPresent] = useState<Record<string, boolean>>({});
  const create = useEducationMutation(
    () => {
      const starts = date ? new Date(date) : new Date();
      return institutionsApi.createAttendanceSession(cohortId, {
        title: title.trim() || "Attendance session",
        startsAt: starts.toISOString(),
        endsAt: new Date(starts.getTime() + 3600_000).toISOString(),
      });
    },
    { cohortId },
  );
  const saveRecords = useEducationMutation(
    (sessionId: string) => institutionsApi.putAttendanceRecords(sessionId, {
      records: students.map((s) => ({
        studentId: s.userId ?? s.id,
        status: present[s.id] ? "PRESENT" : "ABSENT",
      })),
    }),
    { cohortId },
  );
  const ownPercent = useMemo(() => {
    if (!summary) return null;
    const rows = (summary.students as Dto[] | undefined) ?? [];
    const v = (rows[0]?.summary as Dto | undefined)?.percent
      ?? summary.percent ?? summary.attendancePercent;
    return v === undefined || v === null ? null : num(v);
  }, [summary]);
  if (!live) return null;
  return (
    <Card>
      <SectionTitle title="Attendance" detail={canManage ? "Sessions and records for this cohort" : "Your attendance in this cohort"} />
      {ownPercent !== null && !canManage
        ? <p className="text-sm text-ink">Your attendance: <strong>{ownPercent}%</strong></p> : null}
      {sessions.length === 0
        ? <EmptyState title="No attendance sessions yet" detail={canManage ? "Create a session to start marking attendance." : "Sessions will appear here once your instructor creates them."} />
        : <ul className="divide-y divide-border">{sessions.map((s) => (
          <li key={s.id} className="py-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-medium text-ink">{str(s.title, "Attendance session")}
                <span className="block text-xs text-muted">{fmtDate(str(s.date) || str(s.startsAt) || undefined)}
                  {s.presentCount !== undefined ? ` · ${num(s.presentCount)}/${num(s.totalCount)} present` : ""}</span></span>
              <span className="flex items-center gap-2">
                {s.status ? <StatusBadge status={str(s.status)} /> : null}
                {canManage ? <Btn onClick={() => { setMarkingId(markingId === s.id ? null : s.id); setPresent(Object.fromEntries(students.map((st) => [st.id, true]))); }}>
                  {markingId === s.id ? "Close" : "Mark records"}</Btn> : null}
              </span>
            </div>
            {canManage && markingId === s.id ? (
              <div className="mt-3 rounded-xl bg-surface-subtle p-4">
                {students.length === 0
                  ? <p className="text-sm text-muted">No students on the roster yet.</p>
                  : <ul className="grid gap-2 sm:grid-cols-2">{students.map((st) => (
                    <li key={st.id}>
                      <label className="flex items-center gap-2 text-sm text-ink">
                        <input type="checkbox" checked={Boolean(present[st.id])}
                          onChange={(e) => setPresent((p) => ({ ...p, [st.id]: e.target.checked }))}
                          className="h-4 w-4 accent-current" />
                        {st.name} <span className="text-xs text-muted">{present[st.id] ? "Present" : "Absent"}</span>
                      </label>
                    </li>))}</ul>}
                <Btn variant="primary" className="mt-3" disabled={saveRecords.isPending || students.length === 0}
                  onClick={() => saveRecords.mutate(s.id, {
                    onSuccess: () => { setMarkingId(null); notify("Attendance records saved."); },
                    onError: (e) => notify(errMsg(e)),
                  })}>Save records</Btn>
              </div>
            ) : null}
          </li>))}</ul>}
      {canManage ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <Field label="New session title"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Week 18 lab session" /></Field>
          <Field label="Date"><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Btn variant="primary" disabled={create.isPending}
            onClick={() => create.mutate(undefined, {
              onSuccess: () => { setDate(""); notify("Attendance session created."); },
              onError: (e) => notify(errMsg(e)),
            })}>Create session</Btn>
        </div>
      ) : null}
    </Card>
  );
}

export function CompletionPanel() {
  const { live, cohortId, notify, canManage } = useLiveCohort();
  const completion = useCohortStore((s) => s.completion);
  const [confirm, setConfirm] = useState(false);
  const items = ((completion?.items as Dto[] | undefined) ?? []);
  const eligibleIds = items
    .filter((i) => i.eligible === true && (i.completionRecord as Dto | null)?.status !== "ISSUED")
    .map((i) => str((i.student as Dto | undefined)?.id)).filter(Boolean);
  const issuedCount = items.filter((i) => (i.completionRecord as Dto | null)?.status === "ISSUED").length;
  const issue = useEducationMutation(
    () => institutionsApi.issueCompletion(cohortId, { studentIds: eligibleIds }),
    { cohortId },
  );
  if (!live) return null;
  const eligible = eligibleIds.length > 0;
  const issued = items.length > 0 && issuedCount === items.length;
  const detail = completion
    ? `${eligibleIds.length} of ${items.length} student(s) currently meet the completion thresholds; ${issuedCount} completion record(s) issued. Eligibility is evaluated by the server from curriculum, grades and attendance.`
    : "Eligibility has not been evaluated yet.";
  return (
    <Card>
      <SectionTitle title="Cohort Completion" detail="Eligibility and completion issuing" />
      <p className="text-sm text-ink">
        Status: <StatusBadge status={issued ? "Issued" : eligible ? "Eligible" : "Not eligible yet"} />
      </p>
      <p className="mt-2 text-sm text-muted">{detail}</p>
      {canManage && eligible ? (
        confirm ? (
          <div className="mt-4 rounded-xl bg-surface-subtle p-4 text-sm text-ink">
            <p>Issue completion for eligible students in this cohort? This records completion against their academic progress.</p>
            <div className="mt-3 flex gap-2">
              <Btn onClick={() => setConfirm(false)}>Cancel</Btn>
              <Btn variant="primary" disabled={issue.isPending}
                onClick={() => issue.mutate(undefined, {
                  onSuccess: () => { setConfirm(false); notify("Completion issued for eligible students."); },
                  onError: (e) => notify(errMsg(e)),
                })}>Confirm issue</Btn>
            </div>
          </div>
        ) : <Btn variant="primary" className="mt-4" onClick={() => setConfirm(true)}>Issue completion</Btn>
      ) : null}
    </Card>
  );
}

export function CohortResourcesPanel() {
  const { live, cohortId, notify, canManage } = useLiveCohort();
  const resources = useCohortStore((s) => s.resources);
  const [url, setUrl] = useState("");
  const create = useEducationMutation(
    () => institutionsApi.createCohortResource(cohortId, { resourceId: url.trim() }),
    { cohortId },
  );
  const remove = useEducationMutation((id: string) => institutionsApi.deleteCohortResource(cohortId, id), { cohortId });
  const conversation = useEducationMutation(() => institutionsApi.cohortConversation(cohortId, {}), { cohortId });
  if (!live) return null;
  return (
    <Card>
      <SectionTitle title="Cohort Resources" detail="Shared links for this cohort"
        action={<Btn onClick={() => conversation.mutate(undefined, {
          onSuccess: () => notify("Cohort conversation is ready in Messages."),
          onError: (e) => notify(errMsg(e)),
        })}>Open cohort conversation</Btn>} />
      {resources.length === 0
        ? <p className="text-sm text-muted">No resources shared with this cohort yet.</p>
        : <ul className="divide-y divide-border">{resources.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
            <span className="font-medium text-ink">{str((r.resource as Dto | undefined)?.title) || str(r.title) || str(r.name, "Resource")}
              {(r.resource as Dto | undefined)?.url || r.url ? <> · <a className="text-primary hover:underline" href={str((r.resource as Dto | undefined)?.url ?? r.url)} target="_blank" rel="noreferrer">{str((r.resource as Dto | undefined)?.url ?? r.url)}</a></> : null}</span>
            {canManage ? <button className="font-medium text-error-strong hover:underline"
              onClick={() => remove.mutate(r.id, { onError: (e) => notify(errMsg(e)) })}>Remove</button> : null}
          </li>))}</ul>}
      {canManage ? (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Catalogue resource ID"><input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="ID from the resource catalogue" /></Field>
            
          </div>
          <Btn variant="primary" className="mt-3" disabled={!url.trim() || create.isPending}
            onClick={() => create.mutate(undefined, {
              onSuccess: () => { setUrl(""); notify("Resource added."); },
              onError: (e) => notify(errMsg(e)),
            })}>Add resource</Btn>
        </>
      ) : null}
    </Card>
  );
}
