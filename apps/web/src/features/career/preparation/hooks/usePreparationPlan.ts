"use client";
import { usePrep } from "../store/preparation-ui.store";
export function usePreparationPlan() {
  return usePrep((s) => ({ planDays: s.planDays, tasks: s.tasks, stages: s.stages, mode: s.mode }));
}
