"use client";
import {Card,SectionTitle,Field,inputCls,Btn} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function CurriculumSettings(){
  const notify=useCohortStore(s=>s.notify);const mode=useCohortStore(s=>s.mode);
  return <Card><SectionTitle title="Curriculum Settings"/><div className="grid gap-3 sm:grid-cols-2"><Field label="Learning path"><input className={inputCls} defaultValue="Full-Stack PERN Developer"/></Field><Field label="Curriculum version"><input className={inputCls} defaultValue="v2.0"/></Field><Field label="Phase gating"><input className={inputCls} defaultValue="Sequential"/></Field></div>
  <Btn variant="primary" className="mt-4" onClick={()=>notify(mode==="live"?"Curriculum is managed from the Curriculum tab — nothing was saved here.":"Curriculum Settings saved (demo preview).")}>Save</Btn></Card>;
}
