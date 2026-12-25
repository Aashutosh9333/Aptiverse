"use client";
import { LearningActivityChart } from "../overview/LearningActivityChart";
import { LearningOutcomesChart } from "../overview/LearningOutcomesChart";
export function LearningAnalytics() {
  return <div className="grid gap-4 xl:grid-cols-[2fr_1fr]"><LearningActivityChart /><LearningOutcomesChart /></div>;
}
