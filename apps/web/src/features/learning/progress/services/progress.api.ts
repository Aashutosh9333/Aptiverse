import { API_ROUTES } from "@aptiverse/api-contracts";
import type { GoalMetric, LearningGoalItem } from "@aptiverse/types";
import { api } from "@/lib/api";

// B01 analytics + goals API (real PostgreSQL aggregates; no sample data).

export interface Overview {
  range: { days: number; timezone: string };
  enrollments: number;
  completedLessons: number;
  enrolledLessons: number;
  submissions: number;
  evidence: number;
  quizAttempts: number;
  activityInRange: number;
  activeGoals: number;
  achievements: number;
  streak: {
    currentStreak: number;
    longestStreak: number;
    activeDays: number;
    lastActiveDate: string | null;
    timezone: string;
  };
  learningTime: {
    available: boolean;
    measuredSeconds: number | null;
    measuredSessions: number;
    estimatedSeconds: null;
    note: string;
  };
}

export interface ActivityResponse {
  range: { days: number; timezone: string };
  series: { date: string; count: number }[];
  totalInRange: number;
  byType: Record<string, number>;
  recent: {
    id: string;
    type: string;
    entityType: string;
    entityId: string;
    title: string | null;
    occurredAt: string;
  }[];
}

export interface CourseProgress {
  pathId: string;
  slug: string;
  title: string;
  status: string;
  enrolledAt: string;
  totalLessons: number;
  completedLessons: number;
  pct: number;
  lastActivityAt: string | null;
  nextLesson: { slug: string; title: string; href: string } | null;
  href: string;
}

export interface SkillRow {
  name: string;
  exposureTasks: number;
  totalTasks: number;
  coveragePct: number;
  evidence: number;
  verified: boolean;
  savedResources: number;
}

export interface Achievement {
  code: string;
  title: string;
  description: string;
  threshold: number;
  progress: number;
  earned: boolean;
  earnedAt: string | null;
}

export interface GoalInput {
  title: string;
  metricType: GoalMetric;
  targetValue: number;
  targetDate?: string | null;
}

const rangeQs = (days: number, tz: string) =>
  `?days=${days}&tz=${encodeURIComponent(tz)}`;

export const progressApi = {
  overview: (days: number, tz: string, signal?: AbortSignal) =>
    api<Overview>(`${API_ROUTES.analyticsOverview}${rangeQs(days, tz)}`, { signal }),
  activity: (days: number, tz: string, signal?: AbortSignal) =>
    api<ActivityResponse>(
      `${API_ROUTES.analyticsActivity}${rangeQs(days, tz)}&limit=20`,
      { signal },
    ),
  courses: (signal?: AbortSignal) =>
    api<{ items: CourseProgress[] }>(API_ROUTES.analyticsCourses, { signal }),
  skills: (signal?: AbortSignal) =>
    api<{ items: SkillRow[]; note: string }>(API_ROUTES.analyticsSkills, {
      signal,
    }),
  achievements: (signal?: AbortSignal) =>
    api<{ items: Achievement[] }>(API_ROUTES.analyticsAchievements, { signal }),
  goals: (signal?: AbortSignal) =>
    api<{ items: LearningGoalItem[] }>(API_ROUTES.goals, { signal }),
  createGoal: (input: GoalInput) =>
    api<{ item: LearningGoalItem }>(API_ROUTES.goals, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateGoal: (id: string, input: Partial<GoalInput> & { status?: string }) =>
    api<{ item: LearningGoalItem }>(API_ROUTES.goal(id), {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
  deleteGoal: (id: string) =>
    api(API_ROUTES.goal(id), { method: "DELETE" }),
};
