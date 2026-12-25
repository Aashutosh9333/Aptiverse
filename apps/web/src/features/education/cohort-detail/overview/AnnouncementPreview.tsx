"use client";
import {Card,SectionTitle,StatusBadge,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function AnnouncementPreview(){
  const announcements=useCohortStore(s=>s.announcements);const set=useCohortStore(s=>s.set);
  return <Card><SectionTitle title="Announcements" action={<Btn variant="ghost" onClick={()=>set({announcementsOpen:true})}>View all</Btn>}/>
  <ul className="space-y-3">{announcements.slice(0,3).map(a=>(<li key={a.id} className="rounded-2xl bg-surface-subtle p-3"><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold text-ink">{a.title}</p><StatusBadge status={a.status}/></div><p className="mt-1 text-xs text-muted">{a.body}</p></li>))}</ul></Card>;
}
