import {Card,StatusBadge,ProgressBar} from "../components/cohort-ui";
import type {ResearchAssignment} from "../types/cohort.types";
export function ResearchAssignmentCard({item}:{item:ResearchAssignment}){
  return <Card><div className="flex items-start justify-between gap-2"><p className="font-display font-bold text-ink">{item.paper}</p><StatusBadge status={item.status}/></div>
  <p className="mt-1 text-xs text-muted">{item.venue} · Reflection due {item.due}</p>
  <div className="mt-3"><ProgressBar value={Math.round((item.reflections/item.total)*100)}/></div><p className="mt-1 text-xs text-muted">{item.reflections}/{item.total} reflections submitted</p></Card>;
}
