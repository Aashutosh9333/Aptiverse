"use client";
import { Atom, Code2, Database, FileCode2, Network, Server } from "lucide-react";
import type { SkillProgress } from "../types/progress.types";
const ICONS: Record<string, typeof Atom> = {
  JavaScript: FileCode2, React: Atom, TypeScript: Code2, PostgreSQL: Database, "Node.js": Server, "System Design": Network,
};
export function SkillProgressRow({ skill, onDetails }: { skill: SkillProgress; onDetails: (s: SkillProgress) => void }) {
  const Icon = ICONS[skill.name] ?? Code2;
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-3 border-t border-border px-3 py-3 first:border-t-0 hover:bg-surface-subtle md:grid-cols-[180px_1fr_110px_130px_90px]">
      <span className="flex items-center gap-2 font-semibold"><Icon size={18} className="text-primary" />{skill.name}</span>
      <span className="hidden items-center gap-2 md:flex">
        <span className="h-2 flex-1 rounded-full bg-border"><span className="block h-2 rounded-full bg-primary-filled" style={{ width: `${skill.pct}%` }} /></span>
        <b className="text-sm">{skill.pct}%</b>
      </span>
      <span className="hidden text-sm text-muted md:block">{skill.topics}</span>
      <span className="hidden text-sm text-muted md:block">{skill.evidence} {skill.evidence === 1 ? "record" : "records"}</span>
      <button onClick={() => onDetails(skill)} className="text-left text-sm font-semibold text-primary">View Details</button>
    </div>
  );
}
