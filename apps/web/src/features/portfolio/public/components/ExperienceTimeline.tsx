import type { PortfolioExperience } from "../../shared/types/portfolio.types";
export function ExperienceTimeline({ experience }: { experience: PortfolioExperience[] }) {
  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
      {experience.map((x) => (
        <div key={x.role} className="border-l-2 border-pill pl-4">
          <div className="flex flex-wrap justify-between gap-2">
            <h3 className="font-semibold">● {x.role}</h3><span className="text-xs text-muted">{x.when}</span>
          </div>
          <p className="mt-1 text-sm text-muted">{x.body}</p>
        </div>
      ))}
    </div>
  );
}
