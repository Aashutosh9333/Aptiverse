"use client";
import {Card,Avatar,ProgressBar,StatusBadge} from "../components/cohort-ui";
import type {Student} from "../types/cohort.types";
export function StudentRosterCard({student,onOpen}:{student:Student;onOpen:()=>void}){
  return <button onClick={onOpen} className="text-left"><Card className="h-full transition hover:border-primary"><div className="flex items-center gap-3"><Avatar name={student.name}/><div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{student.name}</p><p className="text-xs text-muted">{student.roll} · {student.team}</p></div><span className="ml-auto"><StatusBadge status={student.status}/></span></div>
  <div className="mt-4"><ProgressBar value={student.progress}/></div><p className="mt-2 text-xs text-muted">{student.evidence} evidence records · {student.attendance}% attendance</p></Card></button>;
}
