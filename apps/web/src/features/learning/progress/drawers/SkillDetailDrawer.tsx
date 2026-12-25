"use client";
import Link from "next/link";
import { X } from "lucide-react";
import type { SkillProgress } from "../types/progress.types";
export function SkillDetailDrawer({ skill, onClose }: { skill: SkillProgress | null; onClose: () => void }) {
  if (!skill) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true" aria-label={`Skill details ${skill.name}`} onClick={onClose}>
      <aside className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-xl font-bold">{skill.name}</h2>
          <button onClick={onClose} aria-label="Close drawer"><X size={20} /></button>
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Task coverage</dt><dd className="font-medium">{skill.pct}%</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Tasks touched</dt><dd className="font-medium">{skill.topics}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Practical evidence</dt><dd className="font-medium">{skill.evidence} records</dd></div>
        </dl>
        <div className="mt-4 h-2 rounded-full bg-border"><div className="h-2 rounded-full bg-primary-filled" style={{ width: `${skill.pct}%` }} /></div>
        <p className="mt-3 text-sm text-muted">Coverage is exposure, not a proficiency score. {skill.verified ? "This skill has review-backed evidence." : "Earn review-backed evidence to verify this skill."}</p>
        <Link href="/library" className="mt-5 block rounded-[10px] bg-primary-filled py-3 text-center font-semibold text-white">Find Resources</Link>
      </aside>
    </div>
  );
}
