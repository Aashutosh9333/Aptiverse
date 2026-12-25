import { DEMONSTRATED_SKILLS } from "../data/record.mock";

/** P12 Demonstrated Engineering Skills, each mapped to reviewed criteria. */
export function SkillsSection() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Demonstrated Engineering Skills</h2>
        <span className="text-xs font-semibold text-muted">6 skills verified</span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DEMONSTRATED_SKILLS.map(({ title, area, description, criteriaRefs }) => (
          <article key={title} className="flex flex-col rounded-2xl border border-border bg-canvas p-4">
            <p className="flex items-center justify-between gap-2">
              <b className="font-display text-sm">{title}</b>
              <span className="shrink-0 text-[11px] font-semibold text-muted">{area}</span>
            </p>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{description}</p>
            <p className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-xs">
              <span className="font-mono font-semibold text-primary">{criteriaRefs}</span>
              <button className="font-semibold text-primary">View Evidence</button>
            </p>
          </article>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Skill claims map to reviewed criteria — no arbitrary skill scores.</p>
    </section>
  );
}
