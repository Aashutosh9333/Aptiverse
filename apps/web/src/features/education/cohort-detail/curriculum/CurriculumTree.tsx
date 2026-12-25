"use client";
import {useCohortCurriculum} from "../hooks/useCohortCurriculum";
export function CurriculumTree(){
  const {phases}=useCohortCurriculum();
  return <ol className="space-y-1">{phases.map(p=>(<li key={p.title} className={`rounded-xl px-3 py-2 text-sm ${p.state==="Current phase"?"bg-pill font-semibold text-primary-strong":"text-ink"}`}>{p.weeks} — {p.title}<span className="block pl-1 text-xs font-normal text-muted">{p.modules.join(" · ")}</span></li>))}</ol>;
}
