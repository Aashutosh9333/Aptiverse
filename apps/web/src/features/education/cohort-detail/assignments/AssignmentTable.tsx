"use client";
import {TableWrap,thCls,tdCls,StatusBadge,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
import type {Assignment} from "../types/cohort.types";
export function AssignmentTable({assignments}:{assignments:Assignment[]}){
  const set=useCohortStore(s=>s.set);
  return <TableWrap><thead><tr>{["Assignment","Type","Phase","Due","Submitted","Points","Status",""].map(h=>(<th key={h} className={thCls}>{h}</th>))}</tr></thead>
  <tbody>{assignments.map(a=>(<tr key={a.id}><td className={`${tdCls} font-medium`}>{a.title}</td><td className={tdCls}>{a.type}</td><td className={tdCls}>{a.phase}</td><td className={tdCls}>{a.due}</td><td className={tdCls}>{a.submitted}/{a.total}</td><td className={tdCls}>{a.points}</td><td className={tdCls}><StatusBadge status={a.status}/></td>
  <td className={tdCls}><span className="flex gap-1"><Btn variant="ghost" onClick={()=>set({assignmentId:a.id})}>Detail</Btn><Btn variant="ghost" onClick={()=>set({submissionsFor:a.id})}>Submissions</Btn></span></td></tr>))}</tbody></TableWrap>;
}
