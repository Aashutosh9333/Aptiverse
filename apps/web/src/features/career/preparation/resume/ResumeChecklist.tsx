"use client";import {useResumeAnalysis} from "../hooks/useResumeAnalysis";import {Bar} from "../components/career-ui";
export function ResumeChecklist(){const{checks,score}=useResumeAnalysis();
 return <div><p className="flex justify-between text-sm text-ink"><span>Resume checklist</span><b>{score}%</b></p><div className="my-2"><Bar value={score}/></div>
 <ul className="space-y-1 text-sm">{checks.map(c=><li key={c.label} className={c.ok?"text-success-strong":"text-muted"}>{c.ok?"✓":"○"} {c.label}</li>)}</ul></div>}
