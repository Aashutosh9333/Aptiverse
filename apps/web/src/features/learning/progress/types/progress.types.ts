import type { GoalMetric } from "@aptiverse/types";

export type ProgressTab =
  | "Overview"
  | "Learning Paths"
  | "Skills"
  | "Activity"
  | "Goals";

export interface LearningGoal {
  id: string;
  title: string;
  meta: string;
  /** Null when progress is unavailable (e.g. untracked learning time). */
  pct: number | null;
  status: string;
  metricType: GoalMetric;
  targetValue: number;
  targetDate: string | null;
}

export interface PathProgress {
  id: string;
  title: string;
  level: string;
  total: number;
  done: number;
  last: string;
  lesson: string;
  href: string;
  tech: string[];
}

export interface SkillProgress {
  name: string;
  pct: number;
  topics: string;
  evidence: number;
  exposureTasks: number;
  totalTasks: number;
  verified: boolean;
  savedResources: number;
}

export interface ActivityItem {
  id: string;
  t: string;
  p: string;
  when: string;
  type: string;
}

export interface MilestoneItem {
  t: string;
  when: string;
}

export interface NextStep {
  t: string;
  why: string;
  dur: string;
  href: string;
}

/** Chart bar: label + activity count (never invented hours). */
export interface DayHours {
  d: string;
  h: number;
}

export interface DrawerState {
  title: string;
  body: string;
  href?: string;
  action?: string;
}
