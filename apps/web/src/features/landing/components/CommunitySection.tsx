import Link from "next/link";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { sampleTasks } from "../data/landing.mock";

export function CommunitySection() {
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Build together</p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">Your growth is better with a community.</h2>
        <p className="mt-4 text-muted">Connect with fellow engineers, tackle beginner-friendly open-source issues, and build a transparent contribution history that speaks for itself.</p>
        <ul className="mt-6 space-y-3 text-sm font-medium">
          {["Beginner-friendly open-source tasks, Levels 1–5", "Developer discussions", "Peer learning and feedback", "Contribution history"].map((t) => (
            <li key={t} className="flex items-center gap-2"><BadgeCheck size={17} className="text-success" />{t}</li>
          ))}
        </ul>
        <Link href="/open-source" className="mt-8 inline-flex items-center gap-2 rounded-[10px] bg-primary-filled px-6 py-3 font-semibold text-white hover:bg-primary-strong">Explore open source <ArrowRight size={17} /></Link>
      </div>
      <div className="rounded-2xl border border-border bg-surface p-6">
        <p className="font-display font-bold">Open Source &amp; Discussions</p>
        <p className="text-xs text-muted">Sample tasks from the pilot project</p>
        <div className="mt-5 space-y-3">
          {sampleTasks.map((t) => (
            <article key={t.title} className="rounded-xl border border-border bg-canvas p-4">
              <h3 className="text-sm font-semibold">{t.title}</h3>
              <p className="mt-1 text-xs text-muted">{t.meta}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
