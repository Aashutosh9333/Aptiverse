import { API_ROUTES } from "@aptiverse/api-contracts";
import type { ProjectSummary } from "@aptiverse/types";
import { api } from "@/lib/api";
import type {
  ActiveProject,
  CatalogueCounts,
  Project,
  ProjectLevel,
} from "../types/projects.types";

// B02 real project catalogue API. TanStack Query owns caching; these are
// typed fetchers + view-model mappers (no sample data anywhere).

export interface CatalogueResponse {
  items: ProjectSummary[];
  counts: CatalogueCounts;
  meta: { total: number; page: number; limit: number; pageCount: number; hasMore: boolean };
}

export interface CategoriesResponse {
  categories: { name: string; count: number }[];
  technologies: { name: string; count: number }[];
  skills: string[];
  levels: string[];
  modes: string[];
}

export interface MyProjectItem {
  id: string;
  projectId: string;
  slug: string;
  status: string;
  verified: boolean;
  lastActivityAt: string;
  project: ProjectSummary;
  progress: {
    completedMilestones: number;
    totalMilestones: number;
    pct: number;
    currentMilestone: { title: string } | null;
  } | null;
}

const LEVEL_LABEL: Record<string, ProjectLevel> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export function toProject(p: ProjectSummary): Project {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    desc: p.summary,
    cat: p.category,
    level: LEVEL_LABEL[p.level] ?? "Beginner",
    tech: p.technologies,
    hours:
      p.estimatedHoursMin !== null && p.estimatedHoursMax !== null
        ? `${p.estimatedHoursMin}–${p.estimatedHoursMax} hours`
        : "—",
    milestones: p.milestoneCount,
    mode: p.mode === "guided" ? "Guided" : "Independent",
    recommended: (p.recommendation?.score ?? 0) > 0 && !p.enrolled,
    recommendationReasons: p.recommendation?.reasons ?? [],
    prerequisiteSkills: p.prerequisiteSkills,
    skills: p.skills,
    saved: p.saved,
    enrolled: p.enrolled,
    enrollmentStatus: p.enrollmentStatus,
    progressPct: p.progress?.pct ?? null,
    isPersonal: p.isPersonal,
  };
}

function relativeDay(iso: string): string {
  const then = new Date(iso).getTime();
  const days = Math.floor((Date.now() - then) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString();
}

export function toActiveProject(item: MyProjectItem): ActiveProject {
  return {
    id: item.projectId,
    slug: item.slug,
    title: item.project.title,
    tech: item.project.technologies.join(" · "),
    level: LEVEL_LABEL[item.project.level] ?? "Beginner",
    done: item.progress?.completedMilestones ?? 0,
    total: item.progress?.totalMilestones ?? item.project.milestoneCount,
    current: item.progress?.currentMilestone?.title ?? (item.verified ? "Verified" : "—"),
    last: relativeDay(item.lastActivityAt),
    status: item.status,
    verified: item.verified,
  };
}

export const projectsApi = {
  list: (params: URLSearchParams, signal?: AbortSignal) =>
    api<CatalogueResponse>(`${API_ROUTES.projects}?${params.toString()}`, { signal }),
  categories: (signal?: AbortSignal) =>
    api<CategoriesResponse>(API_ROUTES.projectCategories, { signal }),
  detail: (id: string, signal?: AbortSignal) =>
    api<{ item: ProjectSummary }>(API_ROUTES.project(id), { signal }),
  save: (id: string) => api(API_ROUTES.projectSave(id), { method: "POST", body: "{}" }),
  unsave: (id: string) => api(API_ROUTES.projectSave(id), { method: "DELETE" }),
  enroll: (id: string) =>
    api<{ created: boolean; reactivated: boolean }>(API_ROUTES.projectEnroll(id), {
      method: "POST",
      body: "{}",
    }),
  createPersonal: (title: string) =>
    api<{ item: ProjectSummary; enrollmentId: string }>(API_ROUTES.projectPersonal, {
      method: "POST",
      body: JSON.stringify({ title }),
    }),
  myProjects: (signal?: AbortSignal) =>
    api<{ items: MyProjectItem[]; counts: CatalogueCounts }>(
      `${API_ROUTES.myProjects}?limit=50`,
      { signal },
    ),
  archive: (id: string) =>
    api(API_ROUTES.myProject(id), {
      method: "PATCH",
      body: JSON.stringify({ status: "archived" }),
    }),
};
