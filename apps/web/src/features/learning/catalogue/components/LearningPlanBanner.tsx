import { Sparkles } from "lucide-react";
export function LearningPlanBanner() {
  return (
    <section className="mt-8 flex flex-wrap items-center gap-5 rounded-2xl border border-border bg-pill/50 p-6">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-surface text-accent-purple"><Sparkles size={22} /></span>
            <div className="min-w-0 flex-1 sm:min-w-64">
              <h2 className="font-display font-bold">Not sure where to start?</h2>
              <p className="text-sm text-muted">Create a personalized learning roadmap based on your current skills, career goals and available study time.</p>
            </div>
            <div className="flex gap-2">
              <button className="rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold">Explore Career Paths</button>
              <button className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">Create My Learning Plan</button>
            </div>
          </section>
  );
}
