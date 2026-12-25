"use client";
import {Card,SectionTitle,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function AttentionCenter(){
  const set=useCohortStore(s=>s.set);const students=useCohortStore(s=>s.students);
  const submissions=useCohortStore(s=>s.submissions);const assignments=useCohortStore(s=>s.assignments);
  const mode=useCohortStore(s=>s.mode);
  const atRisk=students.filter(s=>s.status==="At risk");
  const pending=submissions.filter(s=>s.status==="Submitted"||s.status==="Late").length;
  const nextDue=assignments.filter(a=>a.status==="Published")[0];
  return <Card><SectionTitle title="Needs Attention" detail="Private to the teaching team"/>
  <ul className="space-y-3 text-sm">
    <li className="flex justify-between gap-3"><span className="text-ink">{mode==="live"?"Submissions awaiting grading":"Engineering reviews pending"}<span className="block text-xs text-muted">{mode==="live"?`${pending} submission(s) to grade`:"8 submissions awaiting evaluation"}</span></span><Btn variant="ghost" onClick={()=>set({tab:mode==="live"?"assignments":"reviews"})}>{mode==="live"?"Assignments":"Review queue"}</Btn></li>
    <li className="flex justify-between gap-3"><span className="text-ink">Students needing support<span className="block text-xs text-muted">{atRisk.length} {mode==="live"?"students":"in roster"} below expected progress</span></span><Btn variant="ghost" onClick={()=>set({tab:"students"})}>Roster</Btn></li>
    <li className="flex justify-between gap-3"><span className="text-ink">Assignment deadline approaching<span className="block text-xs text-muted">{nextDue?`${nextDue.title} due ${nextDue.due}`:"No published assignments"}</span></span><Btn variant="ghost" onClick={()=>set({tab:"assignments"})}>View</Btn></li>
  </ul></Card>;
}
