import type { MilestoneTask } from "../types/workspace.types";

export interface MilestoneProgress {
  done: number;
  total: number;
  pct: number;
}

export function calculateMilestoneProgress(tasks: MilestoneTask[]): MilestoneProgress {
  const done = tasks.filter((t) => t.done).length;
  const total = tasks.length;
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
}
