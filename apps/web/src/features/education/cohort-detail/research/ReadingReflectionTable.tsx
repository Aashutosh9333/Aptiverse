"use client";
import {TableWrap,thCls,tdCls,StatusBadge} from "../components/cohort-ui";
import {useCohortStudents} from "../hooks/useCohortStudents";
export function ReadingReflectionTable(){
  const students=useCohortStudents().slice(0,6);
  return <TableWrap><thead><tr>{["Student","Paper","Reflection","Status"].map(h=>(<th key={h} className={thCls}>{h}</th>))}</tr></thead>
  <tbody>{students.map((s,i)=>(<tr key={s.id}><td className={`${tdCls} font-medium`}>{s.name}</td><td className={tdCls}>Attention Is All You Need</td><td className={tdCls}>{i%3===2?"—":"Submitted"}</td><td className={tdCls}><StatusBadge status={i%3===2?"Scheduled":"Completed"}/></td></tr>))}</tbody></TableWrap>;
}
