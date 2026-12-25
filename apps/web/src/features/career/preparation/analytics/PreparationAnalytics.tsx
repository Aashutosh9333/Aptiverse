"use client";
import { card } from "../components/career-ui";
import { WeeklyActivityChart } from "./WeeklyActivityChart";
import { PreparationTimeChart } from "./PreparationTimeChart";
import { SkillCoverageChart } from "./SkillCoverageChart";
import { MilestoneProgressChart } from "./MilestoneProgressChart";
import { useCareerAnalytics } from "../hooks/useCareerAnalytics";
import { usePrep } from "../store/preparation-ui.store";
import { READINESS_LABEL } from "../services/career.adapters";
import { PreparationHeatmap } from "./PreparationHeatmap";

export function PreparationAnalytics() {
  const { total, mode, analytics } = useCareerAnalytics();
  const readinessScore = usePrep((s) => s.readinessScore);
  const history = analytics?.readinessHistory ?? [];
  return (
    <div className="space-y-4">
      <section className={card}>
        <h3 className="font-display text-lg font-bold text-ink">Progress &amp; Analytics</h3>
        <p className="text-sm text-muted">
          {mode === "live"
            ? `${total} recorded actions in recent activity · ${READINESS_LABEL}: ${readinessScore !== null ? Math.round(readinessScore) + "%" : "not computed yet"}${history.length ? ` · ${history.length} readiness snapshots` : ""}`
            : `${total}h recorded this week of a 20h goal · Day 24 of 90 · ${READINESS_LABEL} 68% (demo).`}
        </p>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <WeeklyActivityChart /><PreparationTimeChart />
        <SkillCoverageChart /><MilestoneProgressChart />
      </div>
      <PreparationHeatmap />
    </div>
  );
}
