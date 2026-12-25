import Link from "next/link";
import { skills } from "../data/roadmap.mock";
export function SkillsCovered() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="font-display font-bold">Skills You&apos;ll Develop</h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {skills.map((s) => <span key={s} className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium text-primary-strong">{s}</span>)}
                </div>
                <Link href="/progress" className="mt-4 block text-sm font-semibold text-primary">View Skill Profile</Link>
              </section>
  );
}
