import Link from "next/link";
import { ArrowRight, Award } from "lucide-react";
export function ProjectMilestones() {
  return (
    <section className="mt-10">
                <h2 className="font-display text-xl font-bold">Build Along the Way</h2>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  {[
                    ["Completed", "Responsive Portfolio Website", "HTML · CSS · JavaScript · Beginner"],
                    ["In Progress", "Interactive Task Manager", "JavaScript · Intermediate"],
                    ["Upcoming capstone", "Full-Stack Farm Management Platform", "React · Node.js · PostgreSQL · Advanced"],
                  ].map(([status, title, meta]) => (
                    <article key={title} className="rounded-2xl border border-border bg-surface p-5">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${status === "Completed" ? "bg-success-soft text-success-strong" : status === "In Progress" ? "bg-pill text-primary-strong" : "bg-warning-soft text-warning-strong"}`}>{status}</span>
                      <h3 className="mt-3.5 font-display font-bold">{title}</h3>
                      <p className="mt-1 text-sm text-muted">{meta}</p>
                      <Link href="/projects" className="mt-4 flex items-center gap-1 text-sm font-semibold text-primary">View Project <ArrowRight size={15} /></Link>
                    </article>
                  ))}
                </div>
                <div className="mt-4 rounded-2xl border border-border bg-pill/50 p-6 text-center">
                  <Award className="mx-auto text-accent-purple" size={28} />
                  <h3 className="mt-2 font-display font-bold">Complete Your Learning Journey</h3>
                  <p className="mt-1 text-sm text-muted">Earn your verified Full-Stack PERN Developer certificate by completing all milestones.</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs font-medium">
                    {["Complete all modules", "Complete practical projects", "Pass final assessments", "Submit capstone project"].map((s) => (
                      <span key={s} className="rounded-full border border-border bg-surface px-3 py-1.5">{s}</span>
                    ))}
                  </div>
                </div>
              </section>
  );
}
