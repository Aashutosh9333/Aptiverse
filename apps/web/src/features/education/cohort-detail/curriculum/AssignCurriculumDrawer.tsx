"use client";
// Assign curriculum. Demo preview uses the sample path picker; live
// mode assigns a real catalogue item (kind + reference id), which the
// server validates and titles from the catalogue.
import {useState} from "react";
import {DrawerShell,Field,inputCls,Btn} from "../components/cohort-ui";
import {CurriculumMigrationDialog} from "./CurriculumMigrationDialog";
import {institutionsApi} from "../../shared/services/institutions.api";
import {useEducationMutation} from "../../shared/hooks/useInstitutions";
import {useCohortStore} from "../store/cohort-ui.store";
export function AssignCurriculumDrawer(){
  const open=useCohortStore(s=>s.assignCurriculumOpen);const set=useCohortStore(s=>s.set);
  const assignCurriculum=useCohortStore(s=>s.assignCurriculum);
  const mode=useCohortStore(s=>s.mode);const cohortId=useCohortStore(s=>s.cohortId);const notify=useCohortStore(s=>s.notify);
  const [path,setPath]=useState("Full-Stack PERN Developer");const [version,setVersion]=useState("v2.1");const [migrate,setMigrate]=useState(false);
  const [kind,setKind]=useState("LEARNING_PATH");const [refId,setRefId]=useState("");const [title,setTitle]=useState("");
  const add=useEducationMutation(
    ()=>institutionsApi.addCurriculum(cohortId,{kind,refId:refId.trim(),...(title.trim()?{title:title.trim()}:{})}),
    {cohortId},
  );
  if(!open)return null;
  if(mode==="live")return <DrawerShell title="Assign Curriculum" onClose={()=>set({assignCurriculumOpen:false})}>
    <div className="space-y-3">
    <Field label="Catalogue kind"><select className={inputCls} value={kind} onChange={e=>setKind(e.target.value)}>
      <option value="LEARNING_PATH">Learning path</option><option value="COURSE">Course</option>
      <option value="TOPIC">Topic</option><option value="PROJECT">Project</option>
      <option value="RESOURCE">Resource</option><option value="QUIZ">Quiz</option></select></Field>
    <Field label="Catalogue reference ID"><input className={inputCls} value={refId} onChange={e=>setRefId(e.target.value)} placeholder="ID from the learning catalogue"/></Field>
    <Field label="Title override (optional)"><input className={inputCls} value={title} onChange={e=>setTitle(e.target.value)}/></Field>
    <p className="rounded-2xl bg-surface-subtle p-3 text-sm text-muted">The server validates the catalogue reference and tracks each student&apos;s progress against it.</p></div>
    <div className="mt-5 flex justify-end gap-2"><Btn onClick={()=>set({assignCurriculumOpen:false})}>Cancel</Btn>
    <Btn variant="primary" disabled={!refId.trim()||add.isPending} onClick={()=>add.mutate(undefined,{
      onSuccess:()=>{notify("Curriculum assigned to cohort.");set({assignCurriculumOpen:false});},
      onError:(e)=>notify(e instanceof Error?e.message:"Could not assign curriculum."),
    })}>{add.isPending?"Assigning…":"Assign"}</Btn></div>
  </DrawerShell>;
  return <DrawerShell title="Assign Curriculum" onClose={()=>set({assignCurriculumOpen:false})}>
    <div className="space-y-3"><Field label="Learning path"><select className={inputCls} value={path} onChange={e=>setPath(e.target.value)}><option>Full-Stack PERN Developer</option><option>Machine Learning Engineering</option><option>React &amp; TypeScript Development</option></select></Field>
    <Field label="Curriculum version"><select className={inputCls} value={version} onChange={e=>setVersion(e.target.value)}><option>v2.0 (current)</option><option>v2.1</option><option>v3.0 (draft)</option></select></Field>
    <p className="rounded-2xl bg-surface-subtle p-3 text-sm text-muted">Versioned assignment: progress stays attached to the version each student started.</p></div>
    <div className="mt-5 flex justify-end gap-2"><Btn onClick={()=>set({assignCurriculumOpen:false})}>Cancel</Btn>
    <Btn variant="primary" onClick={()=>version==="v2.0"?(assignCurriculum(path,version),set({assignCurriculumOpen:false})):setMigrate(true)}>Assign</Btn></div>
    <CurriculumMigrationDialog open={migrate} onClose={()=>setMigrate(false)} onConfirm={()=>{setMigrate(false);set({assignCurriculumOpen:false});assignCurriculum(path,version);}}/>
  </DrawerShell>;
}
