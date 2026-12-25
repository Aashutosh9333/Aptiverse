import { API_ROUTES } from "@aptiverse/api-contracts";
import type {
  ProjectMilestoneView,
  ProjectProgressSummary,
  ProjectReadiness,
  ProjectSummary,
} from "@aptiverse/types";
import { api } from "@/lib/api";
import type {
  ActivityItem,
  Milestone,
  MilestoneTask,
  ProjectMeta,
  ProjectNote,
  ProjectResource,
  RepositoryInfo,
  SubmissionCheck,
  SubmissionView,
  WorkspaceItemView,
} from "../types/workspace.types";

// B02 real workspace API + view-model mappers. No sample data: guest and
// not-enrolled states come from the same endpoint with zero progress.

export interface WorkspaceResponse {
  project: ProjectSummary & {
    functionalRequirements: string[];
    nonFunctionalRequirements: string[];
    architecture: {
      layers: { label: string; value: string }[];
      facts: { label: string; value: string }[];
    } | null;
  };
  viewer: { signedIn: boolean; enrolled: boolean; isOwner: boolean };
  enrollment: {
    id: string; status: string; startedAt: string;
    repositoryUrl: string | null; verified: boolean;
  } | null;
  milestones: ProjectMilestoneView[];
  progress: ProjectProgressSummary & {
    submissionStatus: string | null;
    verified: boolean;
    evidenceId: string | null;
    note: string;
  };
  readiness: ProjectReadiness;
  submission: SubmissionView | null;
  repository: {
    connected: boolean; repositoryUrl: string | null; fullName: string | null;
    branch: string; deploymentUrl: string | null; readmeUrl: string | null;
    statsAvailable: boolean; statsNote: string;
  };
  items: Record<string, WorkspaceItemView[]>;
  activity: { id: string; type: string; title: string; occurredAt: string }[];
  resources: {
    id: string; title: string; sourceLabel: string; url: string | null;
  }[];
  coach: { label: string; suggestions: string[] };
  recordedTime: { available: boolean; note: string };
}

const LEVEL_LABEL: Record<string, string> = {
  beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced",
};

export function toProjectMeta(ws: WorkspaceResponse): ProjectMeta {
  const p = ws.project;
  const status = ws.progress.verified
    ? "Verified"
    : ws.enrollment
      ? ws.enrollment.status === "archived"
        ? "Archived"
        : ws.enrollment.status === "paused"
          ? "Paused"
          : ws.progress.submissionStatus === "submitted" ||
              ws.progress.submissionStatus === "under-review"
            ? "Under Review"
            : "In Progress"
      : ws.viewer.signedIn
        ? "Not Started"
        : "Guest Preview";
  return {
    id: p.id,
    slug: p.slug,
    category: p.category,
    level: LEVEL_LABEL[p.level] ?? p.level,
    kind: p.isPersonal ? "Personal Project" : p.mode === "guided" ? "Guided Project" : "Independent Project",
    status,
    title: p.title,
    description: p.description,
    techStack: p.technologies,
    estimatedHours:
      p.estimatedHoursMin !== null && p.estimatedHoursMax !== null
        ? `${p.estimatedHoursMin}–${p.estimatedHoursMax} hours`
        : "—",
    verified: ws.progress.verified,
    submissionStatus: ws.progress.submissionStatus,
    isPersonal: p.isPersonal,
  };
}

export function toMilestones(ws: WorkspaceResponse): Milestone[] {
  return ws.milestones.map((m) => ({
    id: m.id,
    n: m.position,
    title: m.title,
    description: m.description,
    status:
      m.status === "completed"
        ? "Completed"
        : m.status === "in_progress"
          ? "In Progress"
          : "Pending",
    tasks: `${m.progress.completedRequired}/${m.progress.totalRequired}`,
    tasksDone: m.progress.completedRequired,
    tasksTotal: m.progress.totalRequired,
    time: m.estimatedHours !== null ? `${m.estimatedHours}h` : "—",
  }));
}

export function toMilestoneTasks(
  ws: WorkspaceResponse,
  milestoneId: string | null,
): MilestoneTask[] {
  const milestone =
    ws.milestones.find((m) => m.id === milestoneId) ??
    ws.milestones.find((m) => m.status === "in_progress") ??
    ws.milestones[0];
  if (!milestone) return [];
  const required: MilestoneTask[] = milestone.tasks.map((t) => ({
    id: t.id,
    label: t.title,
    done: t.progressStatus === "completed",
    status: t.progressStatus,
    required: t.required,
  }));
  const custom: MilestoneTask[] = (ws.items.custom_task ?? []).map((i) => ({
    id: i.id,
    label: `${i.title} (personal task)`,
    done: i.status === "done",
    status: i.status,
    required: false,
    custom: true,
  }));
  return [...required, ...custom];
}

export function toChecks(ws: WorkspaceResponse): SubmissionCheck[] {
  return ws.readiness.checks.map((c) => ({
    key: c.key, label: c.label, done: c.done, detail: c.detail,
  }));
}

export function toRepository(ws: WorkspaceResponse): RepositoryInfo {
  return {
    fullName: ws.repository.fullName ?? "No repository connected",
    branch: ws.repository.branch,
    url: ws.repository.repositoryUrl,
    connected: ws.repository.connected,
    statsAvailable: ws.repository.statsAvailable,
    statsNote: ws.repository.statsNote,
    deploymentUrl: ws.repository.deploymentUrl,
    readmeUrl: ws.repository.readmeUrl,
  };
}

function relative(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString();
}

export function toActivity(ws: WorkspaceResponse): ActivityItem[] {
  return ws.activity.map((a) => ({ id: a.id, t: a.title, when: relative(a.occurredAt) }));
}

export function toNotes(ws: WorkspaceResponse): ProjectNote[] {
  return (ws.items.note ?? []).map((n) => ({
    id: n.id, t: n.title, when: relative(n.updatedAt),
  }));
}

export function toResources(ws: WorkspaceResponse): ProjectResource[] {
  return ws.resources.map((r) => ({
    id: r.id, t: r.title, s: r.sourceLabel, url: r.url,
  }));
}

export const workspaceApi = {
  // Optional-auth aggregate: guests get the public preview (zero
  // progress), enrolled users get their real workspace.
  get: (id: string, signal?: AbortSignal) =>
    api<{ item: WorkspaceResponse }>(API_ROUTES.projectWorkspace(id), { signal }),
  enroll: (id: string) =>
    api(API_ROUTES.projectEnroll(id), { method: "POST", body: "{}" }),
  patchEnrollment: (id: string, patch: Record<string, unknown>) =>
    api(API_ROUTES.myProject(id), { method: "PATCH", body: JSON.stringify(patch) }),
  setTask: (id: string, taskId: string, status: string) =>
    api(API_ROUTES.myProjectTask(id, taskId), {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  createItem: (id: string, body: Record<string, unknown>) =>
    api(API_ROUTES.myProjectItems(id), { method: "POST", body: JSON.stringify(body) }),
  patchItem: (id: string, itemId: string, body: Record<string, unknown>) =>
    api(API_ROUTES.myProjectItem(id, itemId), {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteItem: (id: string, itemId: string) =>
    api(API_ROUTES.myProjectItem(id, itemId), { method: "DELETE" }),
  connectRepository: (id: string, repositoryUrl: string) =>
    api(API_ROUTES.myProjectRepository(id), {
      method: "PATCH",
      body: JSON.stringify({ repositoryUrl }),
    }),
  submitRevision: (id: string, body: Record<string, unknown>) =>
    api(API_ROUTES.myProjectSubmissionRevisions(id), {
      method: "POST",
      body: JSON.stringify(body),
    }),
};
