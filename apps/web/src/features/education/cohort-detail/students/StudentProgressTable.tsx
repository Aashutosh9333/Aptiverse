"use client";
import {TableWrap,thCls,tdCls,Avatar,ProgressBar,StatusBadge,Btn} from "../components/cohort-ui";
import type {Student} from "../types/cohort.types";
export function StudentProgressTable({students}:{students:Student[]}){
  return <TableWrap><thead><tr>{["Student","Progress","Assignments","Projects","Evidence","Attendance","Status",""].map(h=>(<th key={h} className={thCls}>{h}</th>))}</tr></thead>
  <tbody>{students.map(s=>(<tr key={s.id}><td className={tdCls}><span className="flex items-center gap-2"><Avatar name={s.name} size="sm"/><span><span className="block font-medium">{s.name}</span><span className="block text-xs text-muted">{s.roll}</span></span></span></td>
  <td className={tdCls}><ProgressBar value={s.progress}/></td><td className={tdCls}>{s.assignments}/12</td><td className={tdCls}>{s.projects}</td><td className={tdCls}>{s.evidence}</td><td className={tdCls}>{s.attendance}%</td><td className={tdCls}><StatusBadge status={s.status}/></td>
  <td className={tdCls}><StudentRowActions student={s}/></td></tr>))}</tbody></TableWrap>;
}
function StudentRowActions({student}:{student:Student}){
  const set=useCohortStore(s=>s.set);
  return <span className="flex gap-1"><Btn variant="ghost" onClick={()=>set({studentId:student.id})}>View</Btn><Btn variant="ghost" onClick={()=>set({supportStudentId:student.id})}>Support</Btn></span>;
}
import {useCohortStore} from "../store/cohort-ui.store";
