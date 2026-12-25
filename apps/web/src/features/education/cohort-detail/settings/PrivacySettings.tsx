"use client";
import {Card,SectionTitle,Field,inputCls,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function PrivacySettings(){
  const notify=useCohortStore(s=>s.notify);const mode=useCohortStore(s=>s.mode);
  return <Card><SectionTitle title="Privacy Settings"/><div className="grid gap-3 sm:grid-cols-2"><Field label="Student progress visibility"><input className={inputCls} defaultValue="Staff + self"/></Field><Field label="Support plans"><input className={inputCls} defaultValue="Teaching team only"/></Field><Field label="Public ranking"><input className={inputCls} defaultValue="Disabled"/></Field></div>
  <Btn variant="primary" className="mt-4" onClick={()=>notify(mode==="live"?"Privacy defaults are enforced by the server — nothing was saved here.":"Privacy Settings saved (demo preview).")}>Save</Btn></Card>;
}
