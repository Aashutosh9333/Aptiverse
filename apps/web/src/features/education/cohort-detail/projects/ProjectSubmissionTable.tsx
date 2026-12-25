"use client";
import {TableWrap,thCls,tdCls,StatusBadge,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function ProjectSubmissionTable(){
  const reviews=useCohortStore(s=>s.reviews);const set=useCohortStore(s=>s.set);
  return <TableWrap><thead><tr>{["Student","Project submission","Reviewer","Evidence","Status",""].map(h=>(<th key={h} className={thCls}>{h}</th>))}</tr></thead>
  <tbody>{reviews.map(r=>(<tr key={r.id}><td className={`${tdCls} font-medium`}>{r.student}</td><td className={tdCls}>{r.project}</td><td className={tdCls}>{r.reviewer}</td><td className={tdCls}>{r.evidence}</td><td className={tdCls}><StatusBadge status={r.status}/></td>
  <td className={tdCls}><Btn variant="ghost" onClick={()=>set({tab:"reviews"})}>Review</Btn></td></tr>))}</tbody></TableWrap>;
}
