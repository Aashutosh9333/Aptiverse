"use client";
import {Card,SectionTitle,EmptyState} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function MyAcademicFeedback(){
  const mode=useCohortStore(s=>s.mode);
  const submissions=useCohortStore(s=>s.submissions);
  const assignments=useCohortStore(s=>s.assignments);
  if(mode==="live"){
    const graded=submissions.filter(s=>s.grade!==undefined||s.feedback);
    return <Card><SectionTitle title="My Academic Feedback" detail="Only your own released grades and feedback are shown"/>
    {graded.length===0?<EmptyState title="No released feedback yet" detail="Feedback appears here once your instructor releases grades."/>
    :<ul className="space-y-3">{graded.map(s=>{const a=assignments.find(x=>x.id===s.assignmentId);return <li key={s.id} className="rounded-2xl bg-surface-subtle p-3">
      <p className="text-sm font-semibold text-ink">{a?.title??"Assignment"}{s.grade!==undefined?` — ${s.grade}`:""}</p>
      {s.feedback?<p className="mt-1 text-sm text-muted">{s.feedback}</p>:null}
      <p className="mt-1 text-xs text-muted">Submitted {s.submittedAt}</p></li>;})}</ul>}</Card>;
  }
  const items=[["Sneha Deshmukh (you, demo preview)","Prisma Schema Design — 92/100. Clean relations; add a partial index for active loans.","Dec 23, 2026"],["Engineering review","Finance Tracker reports accepted as evidence EVD-2026-290 (demo preview).","Dec 18, 2026"]];
  return <Card><SectionTitle title="My Academic Feedback" detail="Only your own feedback is shown"/>
  <ul className="space-y-3">{items.map(([t,b,d])=>(<li key={t} className="rounded-2xl bg-surface-subtle p-3"><p className="text-sm font-semibold text-ink">{t}</p><p className="mt-1 text-sm text-muted">{b}</p><p className="mt-1 text-xs text-muted">{d}</p></li>))}</ul></Card>;
}
