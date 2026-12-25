"use client";
import {DrawerShell,Avatar,ProgressBar,StatusBadge} from "../components/cohort-ui";
import {StudentMembershipActions} from "./StudentMembershipActions";
import {FollowUpHistory} from "../support/FollowUpHistory";
import {useCohortStore} from "../store/cohort-ui.store";
export function StudentDetailDrawer(){
  const id=useCohortStore(s=>s.studentId);const students=useCohortStore(s=>s.students);const plans=useCohortStore(s=>s.supportPlans);const set=useCohortStore(s=>s.set);
  const s=students.find(x=>x.id===id);if(!s)return null;
  const plan=plans.find(p=>p.studentId===s.id);
  return <DrawerShell title="Student Detail" onClose={()=>set({studentId:null})}>
    <div className="flex items-center gap-3"><Avatar name={s.name}/><div><p className="font-display text-lg font-bold text-ink">{s.name}</p><p className="text-sm text-muted">{s.roll} · {s.email}</p></div><span className="ml-auto"><StatusBadge status={s.status}/></span></div>
    <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
      <div><dt className="text-muted">Curriculum progress</dt><dd className="mt-1"><ProgressBar value={s.progress}/></dd></div>
      <div><dt className="text-muted">Attendance</dt><dd className="font-semibold text-ink">{s.attendance}%</dd></div>
      <div><dt className="text-muted">Assignments</dt><dd className="font-semibold text-ink">{s.assignments}/12 submitted</dd></div>
      <div><dt className="text-muted">Engineering evidence</dt><dd className="font-semibold text-ink">{s.evidence} valid records</dd></div>
      <div><dt className="text-muted">Team</dt><dd className="font-semibold text-ink">{s.team}</dd></div>
      <div><dt className="text-muted">Last active</dt><dd className="font-semibold text-ink">{s.lastActive}</dd></div>
    </dl>
    {plan?<div className="mt-6 rounded-2xl bg-warning-soft p-4"><p className="text-sm font-semibold text-warning-strong">Support plan (private)</p><p className="mt-1 text-sm text-ink">{plan.goal}</p><FollowUpHistory plan={plan}/></div>:null}
    <div className="mt-6"><StudentMembershipActions student={s}/></div>
  </DrawerShell>;
}
