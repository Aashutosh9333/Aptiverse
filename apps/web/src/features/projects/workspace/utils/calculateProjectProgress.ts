import type { Milestone } from "../types/workspace.types";

export interface ProjectProgress {
  completed: number;
  inProgress: number;
  pending: number;
  total: number;
  pct: number;
}

export function calculateProjectProgress(milestones: Milestone[]): ProjectProgress {
  const completed = milestones.filter((m) => m.status === "Completed").length;
  const inProgress = milestones.filter((m) => m.status === "In Progress").length;
  const total = milestones.length;
  return {
    completed,
    inProgress,
    pending: total - completed - inProgress,
    total,
    pct: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}
