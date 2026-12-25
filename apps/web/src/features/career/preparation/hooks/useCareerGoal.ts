"use client";
import { usePrep } from "../store/preparation-ui.store";
export function useCareerGoal() {
  return usePrep((s) => ({
    role: s.role, planDays: s.planDays, set: s.set, mode: s.mode,
    activeGoalId: s.activeGoalId, goals: s.goals, roleOptions: s.roleOptions,
  }));
}
