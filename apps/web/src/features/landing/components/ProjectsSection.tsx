import Link from "next/link";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { sampleProjects } from "../data/landing.mock";

export function ProjectsSection() {
  return (
    <section className="border-y border-border bg-surface">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
        <div className="space-y-4">
          {sampleProjects.map((p) => (
            <article key={p.title} className="rounded-2xl border border-border bg-canvas p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display font-bold">{p.title}</h3>
                <span className="shrink-0 rounded-full bg-warning-soft px-2.5 py-1 text-[11px] font-bold text-warning-strong">{p.level}</span>
              </div>
              <p className="mt-1 text-sm text-muted">{p.desc}</p>
              <div className="mt-3 flex gap-2">{p.tags.map((t) => <span key={t} className="rounded-md bg-pill px-2 py-0.5 text-xs font-medium text-primary-strong">{t}</span>)}</div>
            </article>
          ))}
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Learn by building</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">Turn knowledge into real-world experience.</h2>
          <p className="mt-4 text-muted">Move beyond passive tutorials. Build production-grade software with clear architectural specifications, collaborative workflows, and actionable code reviews.</p>
          <ul className="mt-6 space-y-3 text-sm font-medium">
            {["Practical project challenges", "Collaboration development", "Code reviews and feedback", "Portfolio-ready project evidence"].map((t) => (
              <li key={t} className="flex items-center gap-2"><BadgeCheck size={17} className="text-success" />{t}</li>
            ))}
          </ul>
          <Link href="/projects" className="mt-8 inline-flex items-center gap-2 rounded-[10px] bg-primary-filled px-6 py-3 font-semibold text-white hover:bg-primary-strong">Explore projects <ArrowRight size={17} /></Link>
        </div>
      </div>
    </section>
  );
}
