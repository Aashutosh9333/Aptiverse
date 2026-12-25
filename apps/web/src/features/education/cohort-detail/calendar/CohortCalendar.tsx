"use client";
import {useState} from "react";
import {Card,SectionTitle,Btn,StatusBadge,EmptyState} from "../components/cohort-ui";
import {CalendarFilters} from "./CalendarFilters";
import {AcademicEventDrawer} from "./AcademicEventDrawer";
import {useCohortStore} from "../store/cohort-ui.store";
export function CohortCalendar(){
  const events=useCohortStore(s=>s.events);const [kind,setKind]=useState("All");const [open,setOpen]=useState(false);
  const filtered=events.filter(e=>kind==="All"||e.kind===kind);
  return <div className="space-y-5"><SectionTitle title="Academic Calendar" detail="Semester 2 schedule" action={<Btn variant="primary" onClick={()=>setOpen(true)}>+ Add Event</Btn>}/>
  <CalendarFilters kind={kind} setKind={setKind}/>
  <Card>{filtered.length===0?<EmptyState title="No events" detail="No events of this kind scheduled."/>:
  <ul className="divide-y divide-border">{filtered.map(e=>(<li key={e.id} className="flex items-center justify-between gap-3 py-3"><div><p className="font-medium text-ink">{e.title}</p><p className="text-xs text-muted">{e.date} · {e.detail}</p></div><StatusBadge status={e.kind}/></li>))}</ul>}</Card>
  <AcademicEventDrawer open={open} onClose={()=>setOpen(false)}/></div>;
}
