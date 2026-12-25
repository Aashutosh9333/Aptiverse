"use client";
import {useState} from "react";
import {DialogShell,Avatar,Field,inputCls,Btn} from "./cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function TeachingTeamDialog(){
  const open=useCohortStore(s=>s.teachingTeamOpen);const set=useCohortStore(s=>s.set);const teachingTeam=useCohortStore(s=>s.teachingTeam);const inviteTeaching=useCohortStore(s=>s.inviteTeaching);
  const [email,setEmail]=useState("");
  if(!open)return null;
  return <DialogShell title="Teaching Team Management" onClose={()=>set({teachingTeamOpen:false})}>
    <ul className="mb-5 space-y-3">{teachingTeam.map(m=>(<li key={m.name} className="flex items-center gap-3"><Avatar name={m.name}/><div><p className="text-sm font-semibold text-ink">{m.name}</p><p className="text-xs text-muted">{m.role} · {m.load}</p></div></li>))}</ul>
    <Field label="Invite teaching member (email)"><input className={inputCls} value={email} onChange={e=>setEmail(e.target.value)} placeholder="instructor@college.edu"/></Field>
    <div className="mt-5 flex justify-end gap-2"><Btn onClick={()=>set({teachingTeamOpen:false})}>Close</Btn>
    <Btn variant="primary" disabled={!email.includes("@")} onClick={()=>{inviteTeaching(email);setEmail("");}}>Invite</Btn></div>
  </DialogShell>;
}
