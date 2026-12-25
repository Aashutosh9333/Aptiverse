import type { PortfolioSkillGroup as SkillGroup } from "../types/portfolio.types";

export function PortfolioSkillGroup({ group }: { group: SkillGroup }) {
  return (
    <div className="mt-3">
      <p className="text-xs font-semibold text-muted">{group.group}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {group.skills.map((s) => <span key={s} className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium text-primary-strong">{s}</span>)}
      </div>
    </div>
  );
}
