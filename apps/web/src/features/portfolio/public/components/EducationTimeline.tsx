import type { PortfolioEducation } from "../../shared/types/portfolio.types";
export function EducationTimeline({ education }: { education: PortfolioEducation[] }) {
  return (
    <div className="space-y-3">
      {education.map((e) => (
        <article key={e.degree} className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex flex-wrap justify-between gap-2">
            <h3 className="font-semibold">{e.degree}</h3><span className="text-xs text-muted">{e.when}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {e.subjects.map((t) => <span key={t} className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">{t}</span>)}
          </div>
        </article>
      ))}
    </div>
  );
}
