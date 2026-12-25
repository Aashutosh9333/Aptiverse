"use client";
import { btn, chip, card, Bar, Badge } from "../components/career-ui";
import { usePrep } from "../store/preparation-ui.store";
import { READINESS_LABEL } from "../services/career.adapters";

export function CareerGoalHero() {
  const s = usePrep();
  const taskPct = s.tasksTotal
    ? Math.round((s.tasksDone / s.tasksTotal) * 100) : 0;
  const roadmap = s.overview?.roadmapProgress;
  const roadmapPct = roadmap?.total
    ? Math.round((roadmap.done / roadmap.total) * 100) : 0;
  return (
    <section className={card + " grid gap-6 lg:grid-cols-3"}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          Your Career Goal
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold text-ink">
          {s.role || "No target role yet"}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {s.goalSummary || "Choose a target role to benchmark your skill gaps and roadmap."}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {s.goalStack.map((t) => <span key={t} className={chip}>{t}</span>)}
        </div>
        <p className="mt-3 text-xs text-muted">{s.goalMeta}</p>
      </div>
      <div className="rounded-xl bg-surface-subtle p-4">
        <div className="flex justify-between">
          <h3 className="font-semibold text-ink">
            {s.mode === "live"
              ? s.planDays ? `Target in ${s.planDays} days` : "Preparation Plan"
              : s.planDays ? `${s.planDays}-Day Preparation Plan` : "Preparation Plan"}
          </h3>
          {s.dayOfPlan !== null && s.planDays > 0 && (
            <Badge>Day {s.dayOfPlan} of {s.planDays}</Badge>
          )}
        </div>
        <p className="mt-3 flex justify-between text-sm text-muted">
          <span>Roadmap progress</span>
          <span>{roadmap ? `${roadmap.done} of ${roadmap.total} (${roadmapPct}%)` : `${roadmapPct}%`}</span>
        </p>
        <Bar value={s.mode === "live" ? roadmapPct : 27} />
        <p className="mt-3 flex justify-between text-sm text-muted">
          <span>Preparation tasks</span>
          <span>{s.tasksDone} of {s.tasksTotal} completed ({taskPct}%)</span>
        </p>
        <Bar value={taskPct} tone="bg-success" />
      </div>
      <div className="flex items-center gap-4">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-8 border-primary text-xl font-bold text-ink">
          {s.readinessScore !== null ? `${Math.round(s.readinessScore)}%` : "—"}
        </div>
        <div>
          <h3 className="font-semibold text-ink">{READINESS_LABEL}</h3>
          <p className="text-sm text-muted">{s.readinessNote}</p>
          {s.mode === "live" && s.overview?.readiness && (
            <ul className="mt-1 space-y-0.5 text-xs text-muted">
              {s.overview.readiness.components.map((c) => (
                <li key={c.key} title={c.explanation}>
                  {c.label}: {c.available ? `${Math.round(c.score)}%` : "no data yet"}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex gap-2">
            <button className={btn} onClick={() => s.set({ tab: "roadmap" })}>
              View Career Roadmap
            </button>
            <button className={btn} onClick={() => s.set({ overlay: "goal" })}>
              Edit Goal
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
