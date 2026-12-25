"use client";
import {DrawerShell,StatusBadge} from "../components/cohort-ui";
import {AnnouncementEditor} from "./AnnouncementEditor";
import {useCohortStore} from "../store/cohort-ui.store";
export function CohortAnnouncements(){
  const open=useCohortStore(s=>s.announcementsOpen);const announcements=useCohortStore(s=>s.announcements);const set=useCohortStore(s=>s.set);
  if(!open)return null;
  return <DrawerShell title="Cohort Announcements" onClose={()=>set({announcementsOpen:false})}>
    <ul className="mb-6 space-y-3">{announcements.map(a=>(<li key={a.id} className="rounded-2xl bg-surface-subtle p-4"><div className="flex items-center justify-between gap-2"><p className="font-semibold text-ink">{a.title}</p><StatusBadge status={a.status}/></div>
    <p className="mt-1 text-sm text-muted">{a.body}</p><p className="mt-1 text-xs text-muted">{a.date} · {a.audience}</p></li>))}</ul>
    <AnnouncementEditor/></DrawerShell>;
}
