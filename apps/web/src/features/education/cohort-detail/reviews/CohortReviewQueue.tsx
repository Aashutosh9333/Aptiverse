"use client";
import {Card,SectionTitle,TableWrap,thCls,tdCls,StatusBadge,Btn} from "../components/cohort-ui";
import {ReviewMetrics} from "./ReviewMetrics";
import {ReviewOutcomeSummary} from "./ReviewOutcomeSummary";
import {useCohortStore} from "../store/cohort-ui.store";
import {LiveGatedNotice} from "../../shared/components/education-states";
export function CohortReviewQueue(){
  const reviews=useCohortStore(s=>s.reviews);const set=useCohortStore(s=>s.set);const mode=useCohortStore(s=>s.mode);
  if(mode==="live")return <div className="space-y-5"><SectionTitle title="Engineering Reviews" detail="Independent reviews and valid engineering evidence"/><LiveGatedNotice title="Engineering reviews are not live yet" detail="Independent review queues arrive in a later phase. Grading and feedback are live in the gradebook under Assessments. No sample reviews are shown for signed-in users."/></div>;
  return <div className="space-y-5"><SectionTitle title="Engineering Reviews" detail="Independent reviews and valid engineering evidence"/><ReviewMetrics/>
  <Card><TableWrap><thead><tr>{["Student","Submission","Reviewer","Submitted","Evidence","Status",""].map(h=>(<th key={h} className={thCls}>{h}</th>))}</tr></thead>
  <tbody>{reviews.map(r=>(<tr key={r.id}><td className={`${tdCls} font-medium`}>{r.student}</td><td className={tdCls}>{r.project}</td><td className={tdCls}>{r.reviewer}</td><td className={tdCls}>{r.submitted}</td><td className={tdCls}>{r.evidence}</td><td className={tdCls}><StatusBadge status={r.status}/></td>
  <td className={tdCls}><Btn variant="ghost" onClick={()=>set({reviewAssignId:r.id})}>Assign</Btn></td></tr>))}</tbody></TableWrap></Card>
  <ReviewOutcomeSummary/></div>;
}
