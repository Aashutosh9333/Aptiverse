"use client";
import { PracticeRatingChart } from "./PracticeRatingChart";
import { InterviewActivityChart } from "./InterviewActivityChart";
import { TopicCoverageChart } from "./TopicCoverageChart";
import { RubricComparison } from "./RubricComparison";
import { PracticeHeatmap } from "./PracticeHeatmap";
import { InterviewKPICards } from "../overview/InterviewKPICards";
import { useInterviewStore } from "../store/interview-ui.store";

export function InterviewAnalytics() {
  const { mode, analytics } = useInterviewStore();
  return (
    <div className="space-y-6">
      <InterviewKPICards />
      <PracticeRatingChart />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <TopicCoverageChart />
        <RubricComparison />
        <InterviewActivityChart />
        <PracticeHeatmap />
      </div>
      <p className="text-xs text-muted">
        {mode === "live"
          ? `Analytics come from your real sessions${analytics?.note ? ` — ${analytics.note}` : ""}. They do not predict hiring outcomes.`
          : "Analytics use comparable rubric-rated practice sessions only. They do not predict hiring outcomes."}
      </p>
    </div>
  );
}
