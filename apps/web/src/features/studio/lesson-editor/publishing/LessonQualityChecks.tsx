"use client";
import { useLessonValidation } from "../hooks/useLessonValidation";
export default function LessonQualityChecks(){
  const v=useLessonValidation();
  return <div><p className="text-sm font-semibold text-ink">Quality checks — {v.passed} of {v.total} passed</p>
    <ul className="mt-2 space-y-1.5 text-sm">{v.checks.map(c=>
      <li key={c.label} className={c.passed?"text-success-strong":"text-warning-strong"}>{c.passed?"✓":"○"} {c.label} <span className="text-muted">— {c.detail}</span></li>)}</ul>
    {v.schemaError&&<p className="mt-2 text-sm text-error" role="alert">{v.schemaError}</p>}</div>;
}
