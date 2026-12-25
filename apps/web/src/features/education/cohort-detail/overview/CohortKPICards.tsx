"use client";
import {Card} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function CohortKPICards(){
  const students=useCohortStore(s=>s.students);
  const assignments=useCohortStore(s=>s.assignments);
  const submissions=useCohortStore(s=>s.submissions);
  const reviews=useCohortStore(s=>s.reviews);
  const mode=useCohortStore(s=>s.mode);
  const avgProgress=students.length?Math.round(students.reduce((a,s)=>a+s.progress,0)/students.length):0;
  const pendingGrades=submissions.filter(s=>s.status==="Submitted"||s.status==="Late").length;
  const kpis: [string,string,string][] = mode==="live" ? [
    ["Students",String(students.length),`${students.filter(s=>s.status==="Active").length} active`],
    ["Learning Progress",`${avgProgress}%`,"Average assigned curriculum progress"],
    ["Assignments",String(assignments.length),`${assignments.filter(a=>a.status==="Published").length} published`],
    ["Submissions",String(submissions.length),`${pendingGrades} awaiting grading`],
    ["At Risk",String(students.filter(s=>s.status==="At risk").length),"Below expected progress"],
    ["Engineering Evidence",String(students.reduce((a,s)=>a+s.evidence,0)),"Currently valid review-backed records"],
  ] : [
    ["Students","64","58 active in the last 7 days"],
    ["Learning Progress","76%","Average assigned curriculum progress"],
    ["Active Projects","28","Student project instances in progress"],
    ["Assessments","12","9 closed · 3 open"],
    ["Pending Reviews",String(reviews.filter(r=>r.status==="Pending"||r.status==="In review").length+4),"Awaiting engineering evaluation"],
    ["Engineering Evidence","42","Currently valid review-backed records"],
  ];
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">{kpis.map(([l,v,d])=>(<Card key={l}><p className="text-sm text-muted">{l}</p><p className="mt-3 font-display text-3xl font-bold text-ink">{v}</p><p className="mt-1 text-xs text-muted">{d}</p></Card>))}</div>;
}
