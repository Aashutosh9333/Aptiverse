"use client";
import {useState} from "react";
import {Card,SectionTitle,StatusBadge,Btn,Field,inputCls,EmptyState} from "../components/cohort-ui";
import {useCohortAssignments} from "../hooks/useCohortAssignments";
import {useCohortStore} from "../store/cohort-ui.store";
export function MyAssignments(){
  const {assignments,submissions}=useCohortAssignments();
  const mode=useCohortStore(s=>s.mode);
  const submitAssignment=useCohortStore(s=>s.submitAssignment);
  const [openId,setOpenId]=useState<string|null>(null);
  const [repoUrl,setRepoUrl]=useState("");const [body,setBody]=useState("");
  const visible=assignments.filter(a=>a.status!=="Draft");
  return <Card><SectionTitle title="My Assignments"/>
  {visible.length===0?<EmptyState title="No assignments yet" detail="Published assignments for your cohort will appear here."/>
  :<ul className="space-y-3">{visible.map(a=>{
    const mine=submissions.find(s=>s.assignmentId===a.id);
    return <li key={a.id} className="rounded-2xl border border-border p-3">
      <div className="flex items-center justify-between gap-3"><div><p className="text-sm font-medium text-ink">{a.title}</p>
      <p className="text-xs text-muted">Due {a.due} · {a.points} pts{mine?` · Submitted ${mine.submittedAt}`:""}{mine?.grade!==undefined?` · Grade ${mine.grade}`:""}</p></div>
      <span className="flex items-center gap-2"><StatusBadge status={mine?mine.status:a.status}/>
      {mode==="live"&&a.status==="Published"?<Btn variant="soft" onClick={()=>setOpenId(openId===a.id?null:a.id)}>{mine?"Resubmit":"Submit"}</Btn>:null}</span></div>
      {openId===a.id?<div className="mt-3 space-y-3">
        <Field label="Repository / submission URL"><input className={inputCls} value={repoUrl} onChange={e=>setRepoUrl(e.target.value)} placeholder="https://github.com/you/project"/></Field>
        <Field label="Notes"><textarea className={inputCls} rows={2} value={body} onChange={e=>setBody(e.target.value)}/></Field>
        <Btn variant="primary" disabled={!repoUrl.trim()&&!body.trim()} onClick={()=>{submitAssignment(a.id,{repoUrl:repoUrl.trim()||undefined,body:body.trim()||undefined});setOpenId(null);setRepoUrl("");setBody("");}}>Submit assignment</Btn>
      </div>:null}
    </li>;})}</ul>}</Card>;
}
