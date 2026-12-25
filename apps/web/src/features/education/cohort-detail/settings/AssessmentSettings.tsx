"use client";
import {Card,SectionTitle,Field,inputCls,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function AssessmentSettings(){
  const notify=useCohortStore(s=>s.notify);const mode=useCohortStore(s=>s.mode);
  return <Card><SectionTitle title="Assessment Settings"/><div className="grid gap-3 sm:grid-cols-2"><Field label="Late submission"><input className={inputCls} defaultValue="Accepted with flag"/></Field><Field label="Grade publication"><input className={inputCls} defaultValue="Manual"/></Field><Field label="Attempts"><input className={inputCls} defaultValue="1 per assessment"/></Field></div>
  <Btn variant="primary" className="mt-4" onClick={()=>notify(mode==="live"?"Assessment settings are not part of the live workspace yet — nothing was saved.":"Assessment Settings saved (demo preview).")}>Save</Btn></Card>;
}
