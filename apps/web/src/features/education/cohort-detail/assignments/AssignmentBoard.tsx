"use client";
import {AssignmentCard} from "./AssignmentCard";
import type {Assignment} from "../types/cohort.types";
export function AssignmentBoard({assignments,onOpen}:{assignments:Assignment[];onOpen:(id:string)=>void}){
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{assignments.map(a=>(<AssignmentCard key={a.id} assignment={a} onOpen={()=>onOpen(a.id)}/>))}</div>;
}
