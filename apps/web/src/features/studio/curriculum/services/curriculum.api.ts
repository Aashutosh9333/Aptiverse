import { api } from "@/lib/api";
import type { Course } from "../types/course.types";
import type { ContentReview } from "../types/contentReview.types";
import type {
  LearningPath, LessonRecord, QualityCheck, StudioResource, TreeNode, VersionRecord,
} from "../types/curriculum.types";
import type { Exercise } from "../types/exercise.types";
import type { ModuleRecord } from "../types/module.types";

/** B09 real Curriculum Studio API. PostgreSQL is authoritative; the UI
 *  never falls back to sample data on an authenticated failure. */
export const CURRICULUM_BASE = "/api/v1/curriculum";

export interface CurriculumBootstrap {
  actor: { userId: string; roles: string[]; permissions: string[] };
  totals: {
    paths: number; courses: number; modules: number; lessons: number;
    exercises: number; resources: number; enrollments: number;
    completions: number; assessmentAttempts: number; pendingReviews: number;
  };
  paths: LearningPath[]; courses: Course[]; modules: ModuleRecord[];
  lessons: LessonRecord[]; exercises: Exercise[]; resources: StudioResource[];
  reviews: ContentReview[]; tree: TreeNode[]; selectedPathId: string;
  checks: QualityCheck[]; versions: VersionRecord[];
}

export const curriculumApi = {
  bootstrap: (signal?: AbortSignal) =>
    api<{ item: CurriculumBootstrap }>(`${CURRICULUM_BASE}/bootstrap`, { signal }),
  post: <T = unknown>(path: string, body: unknown = {}) =>
    api<T>(`${CURRICULUM_BASE}${path}`, { method: "POST", body: JSON.stringify(body) }),
  patch: <T = unknown>(path: string, body: unknown) =>
    api<T>(`${CURRICULUM_BASE}${path}`, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T = unknown>(path: string) =>
    api<T>(`${CURRICULUM_BASE}${path}`, { method: "DELETE" }),
  generate: (body: unknown) =>
    api<{ item: { id: string; output: { path: { courses: { title: string; modules: { title: string }[] }[] } } } }>(
      `${CURRICULUM_BASE}/generate`, { method: "POST", body: JSON.stringify(body) }),
};

export const difficultyValue = (label: string): string => {
  const v = label.toLowerCase();
  if (v.includes("advanced") && !v.includes("beginner")) return "advanced";
  if (v.includes("beginner") && !v.includes("advanced")) return "beginner";
  return "intermediate";
};
