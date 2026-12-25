"use client";
import {Btn} from "../components/cohort-ui";
export function CalendarFilters({kind,setKind}:{kind:string;setKind:(v:string)=>void}){
  return <div className="flex flex-wrap gap-2">{["All","Assignment","Exam","Session","Milestone"].map(k=>(<Btn key={k} variant={kind===k?"soft":"default"} onClick={()=>setKind(k)}>{k}</Btn>))}</div>;
}
