"use client";
import {Card,SectionTitle,Field,inputCls,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function MembershipSettings(){
  const notify=useCohortStore(s=>s.notify);const mode=useCohortStore(s=>s.mode);
  return <Card><SectionTitle title="Membership Settings"/><div className="grid gap-3 sm:grid-cols-2"><Field label="Join policy"><input className={inputCls} defaultValue="Invite only"/></Field><Field label="Seat limit"><input className={inputCls} defaultValue="70"/></Field><Field label="Waitlist"><input className={inputCls} defaultValue="Enabled"/></Field></div>
  <Btn variant="primary" className="mt-4" onClick={()=>notify(mode==="live"?"Membership settings are managed through institution settings — nothing was saved.":"Membership Settings saved (demo preview).")}>Save</Btn></Card>;
}
