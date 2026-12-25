import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { paths } from "../data/landing.mock";
import { SectionHeading } from "./SectionHeading";

export function LearningPathsSection() {
  return (
    <section className="border-y border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionHeading kicker="Learning paths" title="Start learning. Build your future."
          sub="Structured, project-driven curricula designed to take you from fundamentals to production." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {paths.map((p) => (
            <article key={p.title} className="flex flex-col rounded-2xl border border-border bg-canvas p-6">
              <span className={`w-fit rounded-full px-2.5 py-1 text-[11px] font-bold ${p.live ? "bg-success-soft text-success-strong" : "bg-surface-subtle text-muted"}`}>{p.status}</span>
              <h3 className="mt-4 font-display text-lg font-bold leading-snug">{p.title}</h3>
              <p className="mt-2 text-sm text-muted">{p.level} · {p.modules} modules · {p.lessons} lessons</p>
              <Link href="/learn" className={`mt-auto inline-flex items-center gap-1 pt-6 text-sm font-semibold ${p.live ? "text-primary" : "pointer-events-none text-muted"}`}>
                {p.live ? "Start learning" : "Notify me"} <ArrowRight size={15} />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
