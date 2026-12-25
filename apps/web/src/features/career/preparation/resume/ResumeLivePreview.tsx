"use client";
import {useResumeStore} from "../store/resume-editor.store";
export function ResumeLivePreview({full}:{full?:boolean}){const r=useResumeStore(s=>s.resume);
 return <article className={"rounded-xl border border-border bg-surface p-5 text-sm text-ink "+(full?"mx-auto max-w-2xl":"")}>
  <h3 className="font-display text-xl font-bold">{r.name}</h3><p className="text-muted">{r.title} · {r.location} · {r.email}</p>
  <p className="mt-1 text-xs text-muted">Template: {r.template}{r.targetJob?" · Tailored for: "+r.targetJob:""}</p>
  {[["Summary",r.summary],["Skills",r.skills],["Experience",r.experience],["Projects",r.projects],["Education",r.education],["Certifications",r.certifications],["Links",r.links]].map(([h,b])=>
   <section key={h} className="mt-4"><h4 className="border-b border-border pb-1 font-semibold uppercase tracking-wide text-primary-strong">{h}</h4><p className="mt-1 whitespace-pre-wrap">{b}</p></section>)}
 </article>}
