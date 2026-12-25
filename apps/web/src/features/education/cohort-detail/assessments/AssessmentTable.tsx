"use client";
import {TableWrap,thCls,tdCls,StatusBadge,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
import type {Assessment} from "../types/cohort.types";
export function AssessmentTable({assessments}:{assessments:Assessment[]}){
  const set=useCohortStore(s=>s.set);
  return <TableWrap><thead><tr>{["Assessment","Kind","Date","Attempts","Average","Status",""].map(h=>(<th key={h} className={thCls}>{h}</th>))}</tr></thead>
  <tbody>{assessments.map(a=>(<tr key={a.id}><td className={`${tdCls} font-medium`}>{a.title}</td><td className={tdCls}>{a.kind}</td><td className={tdCls}>{a.date}</td><td className={tdCls}>{a.attempts}/64</td><td className={tdCls}>{a.average?`${a.average}%`:"—"}</td><td className={tdCls}><StatusBadge status={a.status}/></td>
  <td className={tdCls}><span className="flex gap-1"><Btn variant="ghost" onClick={()=>set({evaluationId:a.id})}>Evaluate</Btn><Btn variant="ghost" onClick={()=>set({assessmentId:a.id})}>Edit</Btn></span></td></tr>))}</tbody></TableWrap>;
}
