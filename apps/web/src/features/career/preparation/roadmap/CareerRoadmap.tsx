"use client";
import { btn, btnPrimary, card } from "../components/career-ui";
import { RoadmapMilestone } from "./RoadmapMilestone";
import { WeeklyPreparationPlan } from "./WeeklyPreparationPlan";
import { DailyPreparationPlan } from "./DailyPreparationPlan";
import { PreparationCalendar } from "./PreparationCalendar";
import { usePrep } from "../store/preparation-ui.store";
import { usePreparationPlan } from "../hooks/usePreparationPlan";
import { useCareerMutations } from "../hooks/useCareer";

export function CareerRoadmap() {
  const { planDays, stages, mode } = usePreparationPlan();
  const set = usePrep((s) => s.set);
  const activeGoalId = usePrep((s) => s.activeGoalId);
  const { generateRoadmap, generatingRoadmap, live } = useCareerMutations();
  return (
    <div className="space-y-4">
      <section className={card}>
        <div className="flex flex-wrap justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">Career Roadmap</h3>
            <p className="text-sm text-muted">
              {planDays ? `${planDays}-day plan · ` : ""}
              {mode === "live"
                ? `${stages.length} phases from your skill gaps`
                : "Day 24 · 6 stages from foundations to job offers (demo)"}
            </p>
          </div>
          <div className="flex gap-2">
            {live && activeGoalId && (
              <button className={btn} disabled={generatingRoadmap} onClick={generateRoadmap}>
                {generatingRoadmap ? "Generating…" : stages.length ? "Regenerate Roadmap" : "Generate Roadmap"}
              </button>
            )}
            <button className={btnPrimary} onClick={() => set({ overlay: "plan" })}>
              Create New Plan
            </button>
          </div>
        </div>
      </section>
      {stages.length === 0 ? (
        <section className={card + " text-center"}>
          <p className="text-sm text-muted">
            {live
              ? activeGoalId
                ? "No roadmap generated yet for this goal."
                : "Set a career goal first, then generate a roadmap from your skill gaps."
              : "No roadmap stages."}
          </p>
          {live && activeGoalId && (
            <button className={btnPrimary + " mt-3"} disabled={generatingRoadmap} onClick={generateRoadmap}>
              Generate Roadmap
            </button>
          )}
        </section>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {stages.map((s, i) => <RoadmapMilestone key={s.id} stage={s} index={i} />)}
        </div>
      )}
      <WeeklyPreparationPlan />
      <DailyPreparationPlan />
      <PreparationCalendar />
    </div>
  );
}
