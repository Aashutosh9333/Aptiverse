"use client";
import type { SkillProgress } from "../types/progress.types";
import { SkillProgressRow } from "./SkillProgressRow";
export function TechnicalSkillsTable({ skills, onDetails }: { skills: SkillProgress[]; onDetails: (s: SkillProgress) => void }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="font-display text-lg font-bold">Technical Skills</h2>
        <p className="text-sm text-muted">Coverage is task exposure, not a proficiency score. Verified means review-backed evidence exists.</p></div>
        <span className="text-xs text-muted">{skills.length} core technologies</span>
      </div>
      <div className="mt-4 hidden grid-cols-[180px_1fr_110px_130px_90px] gap-3 px-3 pb-2 text-xs font-semibold text-muted md:grid" aria-hidden="true">
        <span>Technology</span><span>Curriculum Coverage</span><span>Tasks Touched</span><span>Practical Evidence</span><span>Action</span>
      </div>
      <div>{skills.length === 0 ? <p className="py-4 text-sm text-muted">No skill exposure yet — claim a contribution task or save resources to build this view.</p> : skills.map((s) => <SkillProgressRow key={s.name} skill={s} onDetails={onDetails} />)}</div>
    </section>
  );
}
