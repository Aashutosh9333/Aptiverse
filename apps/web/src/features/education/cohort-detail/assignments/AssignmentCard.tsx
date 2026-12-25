"use client";
import {Card,StatusBadge,ProgressBar} from "../components/cohort-ui";
import type {Assignment} from "../types/cohort.types";
export function AssignmentCard({assignment,onOpen}:{assignment:Assignment;onOpen:()=>void}){
  return <button onClick={onOpen} className="text-left"><Card className="h-full transition hover:border-primary"><div className="flex items-start justify-between gap-2"><p className="font-display font-bold text-ink">{assignment.title}</p><StatusBadge status={assignment.status}/></div>
  <p className="mt-1 text-xs text-muted">{assignment.type} · Due {assignment.due} · {assignment.points} pts</p>
  <div className="mt-3"><ProgressBar value={Math.round((assignment.submitted/assignment.total)*100)}/></div><p className="mt-1 text-xs text-muted">{assignment.submitted}/{assignment.total} submitted</p></Card></button>;
}
