"use client";
import { useLessonValidation } from "../hooks/useLessonValidation";
export default function LessonReadiness(){
  const v=useLessonValidation();
  return <div className="rounded-2xl border border-border bg-surface-subtle/60 p-3">
    <div className="flex justify-between text-sm"><strong className="text-ink">Lesson readiness</strong><span className="text-muted">{v.passed} of {v.total} checks</span></div>
    <div className="mt-2 h-2 rounded-full bg-border"><div className="h-2 rounded-full bg-primary" style={{width:`${(v.passed/v.total)*100}%`}}/></div>
    <ul className="mt-2 space-y-1 text-sm">{v.checks.map(c=><li key={c.label} className={c.passed?"text-success-strong":"text-muted"}>{c.passed?"✓":"○"} {c.label}</li>)}</ul>
  </div>;
}
