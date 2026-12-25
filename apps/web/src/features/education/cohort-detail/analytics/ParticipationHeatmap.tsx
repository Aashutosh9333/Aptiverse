"use client";
import {Card,SectionTitle,EmptyState} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function ParticipationHeatmap(){
  const mode=useCohortStore(s=>s.mode);
  if(mode==="live")return <Card><SectionTitle title="Participation Heatmap" detail="Cohort activity"/><EmptyState title="No participation series yet" detail="Daily participation appears once cohort analytics data is available."/></Card>;
  const days=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const cells=Array.from({length:35},(_,i)=>((i*37)%5));
  const tone=["bg-surface-subtle","bg-pill","bg-accent-cyan/40","bg-primary/60","bg-primary-filled"];
  return <Card><SectionTitle title="Participation Heatmap" detail="Last 5 weeks, cohort activity (demo preview)"/>
  <div className="grid max-w-md grid-cols-7 gap-1.5">{cells.map((v,i)=>(<span key={i} title={`${days[i%7]} activity level ${v}`} className={`h-6 rounded ${tone[v]}`}/>))}</div>
  <p className="mt-2 flex max-w-md justify-between text-[11px] text-muted">{days.map(d=>(<span key={d}>{d}</span>))}</p></Card>;
}
