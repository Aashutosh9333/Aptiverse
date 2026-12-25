import Link from "next/link";
import { ArrowRight, BadgeCheck, BookOpen, Briefcase, FlaskConical, FolderGit2, GitPullRequest, LibraryBig, NotebookPen, Users } from "lucide-react";
import { pillars } from "../data/landing.mock";
import { SectionHeading } from "./SectionHeading";

const icons: Record<string, typeof BookOpen> = { BookOpen, NotebookPen, LibraryBig, FolderGit2, GitPullRequest, Users, FlaskConical, BadgeCheck, Briefcase };
const tones: Record<string, string> = { success: "bg-success-soft text-success-strong", cyan: "bg-pill text-accent-cyan", primary: "bg-pill text-primary-strong", purple: "bg-pill text-accent-purple", warning: "bg-warning-soft text-warning-strong" };

export function EcosystemSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <SectionHeading kicker="One connected ecosystem" title="Everything you need to grow in technology."
        sub="Move seamlessly from learning a concept to building something meaningful and proving what you can do." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {pillars.map((p) => {
          const Icon = icons[p.icon];
          return (
            <article key={p.name} className="rounded-2xl border border-border bg-surface p-6 transition hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5">
              <span className={`grid h-11 w-11 place-items-center rounded-xl ${tones[p.tone]}`}><Icon size={22} /></span>
              <h3 className="mt-4 font-display text-lg font-bold">{p.name}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{p.desc}</p>
              <Link href="/learn" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">Explore <ArrowRight size={15} /></Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
