"use client";
import {useState} from "react";
import {Card,SectionTitle,Field,inputCls,Btn,Avatar} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function CohortDiscussions(){
  const discussions=useCohortStore(s=>s.discussions);const add=useCohortStore(s=>s.addDiscussion);
  const [title,setTitle]=useState("");const [body,setBody]=useState("");
  return <div className="space-y-5"><SectionTitle title="Cohort Discussions" detail="Cohort-private academic discussions"/>
  <Card><div className="space-y-3"><Field label="New discussion title"><input className={inputCls} value={title} onChange={e=>setTitle(e.target.value)}/></Field>
  <Field label="Details"><textarea className={inputCls} rows={3} value={body} onChange={e=>setBody(e.target.value)}/></Field>
  <Btn variant="primary" disabled={title.length<4} onClick={()=>{add(title,body);setTitle("");setBody("");}}>Post discussion</Btn></div></Card>
  <div className="space-y-3">{discussions.map(d=>(<Card key={d.id}><div className="flex items-center gap-3"><Avatar name={d.author} size="sm"/><div><p className="font-display font-bold text-ink">{d.title}</p><p className="text-xs text-muted">{d.author} · {d.time} · {d.tag} · {d.replies} replies</p></div></div>
  <p className="mt-3 text-sm text-ink">{d.body}</p></Card>))}</div></div>;
}
