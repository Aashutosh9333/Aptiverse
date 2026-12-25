"use client";
import {useState} from "react";
import {DialogShell,Field,inputCls,Btn} from "../components/cohort-ui";
import {teamSchema} from "../validation/cohort.schema";
import {useCohortStore} from "../store/cohort-ui.store";
export function CreateTeamDialog(){
  const open=useCohortStore(s=>s.createTeamOpen);const set=useCohortStore(s=>s.set);const createTeam=useCohortStore(s=>s.createTeam);const students=useCohortStore(s=>s.students);
  const [name,setName]=useState("");const [project,setProject]=useState("Campus Placement Portal");const [mentor,setMentor]=useState("Prof. Rahul Mehta");const [members,setMembers]=useState<string[]>([]);const [error,setError]=useState("");
  if(!open)return null;
  const toggle=(n:string)=>setMembers(m=>m.includes(n)?m.filter(x=>x!==n):[...m,n]);
  return <DialogShell title="Create Project Team" onClose={()=>set({createTeamOpen:false})}>
    <div className="space-y-3"><Field label="Team name"><input className={inputCls} value={name} onChange={e=>setName(e.target.value)} placeholder="Team D"/></Field>
    <Field label="Project"><select className={inputCls} value={project} onChange={e=>setProject(e.target.value)}><option>Campus Placement Portal</option><option>Hostel Mess Management API</option></select></Field>
    <Field label="Mentor"><select className={inputCls} value={mentor} onChange={e=>setMentor(e.target.value)}><option>Prof. Rahul Mehta</option><option>Dr. Priya Sharma</option><option>Prof. Neha Kulkarni</option></select></Field>
    <Field label={`Members (${members.length} selected)`} error={error}><div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">{students.slice(0,12).map(s=>(<button key={s.id} onClick={()=>toggle(s.name)} className={`rounded-full px-2.5 py-1 text-xs font-medium ${members.includes(s.name)?"bg-primary-filled text-white":"bg-surface-subtle text-ink"}`}>{s.name}</button>))}</div></Field></div>
    <div className="mt-5 flex justify-end gap-2"><Btn onClick={()=>set({createTeamOpen:false})}>Cancel</Btn>
    <Btn variant="primary" onClick={()=>{const r=teamSchema.safeParse({name,project,mentor});if(!r.success){setError(r.error.issues[0].message);return;}if(members.length<2){setError("Select at least 2 members.");return;}createTeam({name,project,mentor},members);set({createTeamOpen:false});}}>Create team</Btn></div>
  </DialogShell>;
}
