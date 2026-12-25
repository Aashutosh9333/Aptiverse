import { Prisma } from "@prisma/client";
import { db } from "../../lib/db.js";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
  isUniqueViolation,
} from "../../shared/errors.js";
import { isSafeExternalUrl, sanitizeString } from "../../shared/security.js";
import {
  evaluateAchievements,
  recordActivity,
  type DbLike,
} from "../activity/service.js";
import {
  PERSONAL_PROJECT_MILESTONES,
  PERSONAL_PROJECT_REQUIREMENTS,
  slugify,
} from "./catalogue-seed-data.js";

// B02 project catalogue + workspace service. PostgreSQL is authoritative:
// progress, readiness and recommendations are computed server-side from
// rows, never accepted from the client. 100% task progress is NOT verified
// evidence — verification only comes from the shared review engine
// (review-adapter.ts) issuing SkillEvidence.

export const PROJECT_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export const PROJECT_MODES = ["guided", "independent"] as const;
export const ENROLLMENT_STATUSES = [
  "active",
  "paused",
  "archived",
  "completed",
] as const;
export const TASK_PROGRESS_STATUSES = [
  "pending",
  "in_progress",
  "completed",
] as const;
export const WORKSPACE_ITEM_KINDS = [
  "note",
  "test_case",
  "deliverable",
  "architecture_decision",
  "custom_task",
] as const;
export const WORKSPACE_ITEM_STATUSES = [
  "open",
  "passed",
  "failed",
  "done",
] as const;
export const CATALOGUE_TABS = [
  "all",
  "recommended",
  "guided",
  "independent",
  "mine",
  "saved",
  "completed",
] as const;
export type CatalogueTab = (typeof CATALOGUE_TABS)[number];

// ---------------------------------------------------------------------------
// Pure helpers (unit-tested)
// ---------------------------------------------------------------------------

export interface TaskLike {
  id: string;
  required: boolean;
}
export interface MilestoneLike {
  id: string;
  position: number;
  title: string;
  required: boolean;
  tasks: TaskLike[];
}

export interface ProgressSummary {
  completedRequiredTasks: number;
  totalRequiredTasks: number;
  completedTasks: number;
  totalTasks: number;
  /** Required-task completion %. Never implies verified evidence. */
  pct: number;
  completedMilestones: number;
  totalMilestones: number;
  currentMilestone: { id: string; position: number; title: string } | null;
}

/** Server progress: completed required tasks / total required tasks. */
export function computeProgress(
  milestones: MilestoneLike[],
  completedTaskIds: ReadonlySet<string>,
): ProgressSummary {
  let completedRequired = 0;
  let totalRequired = 0;
  let completed = 0;
  let total = 0;
  let completedMilestones = 0;
  let current: ProgressSummary["currentMilestone"] = null;
  const sorted = [...milestones].sort((a, b) => a.position - b.position);
  for (const milestone of sorted) {
    const requiredTasks = milestone.tasks.filter((t) => t.required);
    const doneRequired = requiredTasks.filter((t) =>
      completedTaskIds.has(t.id),
    ).length;
    totalRequired += requiredTasks.length;
    completedRequired += doneRequired;
    total += milestone.tasks.length;
    completed += milestone.tasks.filter((t) =>
      completedTaskIds.has(t.id),
    ).length;
    const milestoneDone =
      requiredTasks.length > 0 && doneRequired === requiredTasks.length;
    if (milestoneDone) completedMilestones += 1;
    else if (!current && milestone.required) {
      current = {
        id: milestone.id,
        position: milestone.position,
        title: milestone.title,
      };
    }
  }
  return {
    completedRequiredTasks: completedRequired,
    totalRequiredTasks: totalRequired,
    completedTasks: completed,
    totalTasks: total,
    pct:
      totalRequired === 0
        ? 0
        : Math.round((completedRequired / totalRequired) * 100),
    completedMilestones,
    totalMilestones: sorted.length,
    currentMilestone: current,
  };
}

export type MilestoneDerivedStatus = "completed" | "in_progress" | "pending";

export function milestoneStatus(
  milestone: MilestoneLike,
  completedTaskIds: ReadonlySet<string>,
  currentMilestoneId: string | null,
): MilestoneDerivedStatus {
  const required = milestone.tasks.filter((t) => t.required);
  if (
    required.length > 0 &&
    required.every((t) => completedTaskIds.has(t.id))
  ) {
    return "completed";
  }
  if (milestone.id === currentMilestoneId) return "in_progress";
  return milestone.tasks.some((t) => completedTaskIds.has(t.id))
    ? "in_progress"
    : "pending";
}

/** Client-requestable enrollment transitions (completed is server-only). */
export function enrollmentTransitionAllowed(
  from: string,
  to: string,
): boolean {
  if (from === to) return true;
  const allowed: Record<string, string[]> = {
    active: ["paused", "archived"],
    paused: ["active", "archived"],
    archived: ["active"],
    completed: [],
  };
  return (allowed[from] ?? []).includes(to);
}

/** https://github.com/owner/repo(.git)? — the only accepted repo shape. */
export function isGithubRepoUrl(value: unknown): boolean {
  if (typeof value !== "string" || value.length > 2048) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.hostname !== "github.com") return false;
  if (url.username || url.password || url.search || url.hash) return false;
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length !== 2) return false;
  const repo = parts[1].replace(/\.git$/, "");
  return /^[A-Za-z0-9_.-]+$/.test(parts[0]) && /^[A-Za-z0-9_.-]+$/.test(repo);
}

export function githubFullName(repoUrl: string): string | null {
  if (!isGithubRepoUrl(repoUrl)) return null;
  const parts = new URL(repoUrl).pathname.split("/").filter(Boolean);
  return `${parts[0]}/${parts[1].replace(/\.git$/, "")}`;
}

export interface ReadinessInput {
  hasRequirements: boolean;
  repositoryUrl: string | null;
  hasArchitecture: boolean;
  requiredTasksComplete: boolean;
  testCasesTotal: number;
  testCasesPassed: number;
  readmeUrl: string | null;
  deploymentUrl: string | null;
  summary: string | null;
}

export interface ReadinessCheck {
  key: string;
  label: string;
  done: boolean;
  detail: string;
}

export function readinessChecks(input: ReadinessInput): {
  checks: ReadinessCheck[];
  passed: number;
  total: number;
  ready: boolean;
  missing: string[];
} {
  const checks: ReadinessCheck[] = [
    {
      key: "requirements",
      label: "Project requirements documented",
      done: input.hasRequirements,
      detail: input.hasRequirements
        ? "Requirements are documented on the project."
        : "Add functional requirements before submitting.",
    },
    {
      key: "repository",
      label: "Repository connected",
      done: Boolean(input.repositoryUrl && isGithubRepoUrl(input.repositoryUrl)),
      detail: input.repositoryUrl
        ? input.repositoryUrl
        : "Connect your GitHub repository.",
    },
    {
      key: "architecture",
      label: "Architecture documented",
      done: input.hasArchitecture,
      detail: input.hasArchitecture
        ? "Architecture is documented."
        : "Record an architecture decision in the workspace.",
    },
    {
      key: "milestones",
      label: "All mandatory milestones completed",
      done: input.requiredTasksComplete,
      detail: input.requiredTasksComplete
        ? "Every required task is complete."
        : "Complete all required milestone tasks.",
    },
    {
      key: "tests",
      label: "Required tests passed",
      done: input.testCasesTotal > 0 && input.testCasesPassed === input.testCasesTotal,
      detail:
        input.testCasesTotal === 0
          ? "Add at least one test case in the Testing tab and mark it passed."
          : `${input.testCasesPassed}/${input.testCasesTotal} test cases passed.`,
    },
    {
      key: "readme",
      label: "README completed",
      done: Boolean(input.readmeUrl && isSafeExternalUrl(input.readmeUrl)),
      detail: input.readmeUrl ?? "Provide a README URL when submitting.",
    },
    {
      key: "deployment",
      label: "Deployment or approved alternative provided",
      done: Boolean(input.deploymentUrl && isSafeExternalUrl(input.deploymentUrl)),
      detail: input.deploymentUrl ?? "Provide a deployment URL when submitting.",
    },
    {
      key: "summary",
      label: "Final implementation summary added",
      done: Boolean(input.summary && input.summary.trim().length >= 10),
      detail: input.summary
        ? "Summary provided."
        : "Add a final implementation summary (10+ characters).",
    },
  ];
  const passed = checks.filter((c) => c.done).length;
  return {
    checks,
    passed,
    total: checks.length,
    ready: passed === checks.length,
    missing: checks.filter((c) => !c.done).map((c) => c.key),
  };
}

export interface RecommendationProfile {
  /** Technologies from enrolled/saved projects (lowercase). */
  technologies: ReadonlySet<string>;
  /** Highest level among enrolled projects, if any. */
  currentLevel: string | null;
  enrolledProjectIds: ReadonlySet<string>;
  completedProjectIds: ReadonlySet<string>;
}

const LEVEL_ORDER: Record<string, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

/**
 * Deterministic, transparent recommendation scoring (no AI): technology
 * overlap with what the user already builds, level fit, featured flag.
 * Every point is explained in `reasons`.
 */
export function recommendationScore(
  project: {
    id: string;
    level: string;
    featured: boolean;
    technologies: string[];
  },
  profile: RecommendationProfile,
): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;
  const overlap = project.technologies.filter((t) =>
    profile.technologies.has(t.toLowerCase()),
  );
  if (overlap.length > 0) {
    score += overlap.length * 10;
    reasons.push(`Uses ${overlap.join(", ")} from your current projects`);
  }
  if (project.featured) {
    score += 15;
    reasons.push("Featured project");
  }
  const projectLevel = LEVEL_ORDER[project.level] ?? 0;
  if (profile.currentLevel) {
    const current = LEVEL_ORDER[profile.currentLevel] ?? 0;
    if (projectLevel === current) {
      score += 10;
      reasons.push(`Matches your current ${project.level} level`);
    } else if (projectLevel === current + 1) {
      score += 8;
      reasons.push(`Next step up from your current level`);
    } else if (projectLevel < current) {
      score += 2;
      reasons.push("Below your current level — quick win");
    }
  } else if (projectLevel === 0) {
    score += 10;
    reasons.push("Beginner-friendly starting point");
  }
  if (profile.enrolledProjectIds.has(project.id)) score -= 1000;
  if (profile.completedProjectIds.has(project.id)) score -= 1000;
  if (reasons.length === 0) reasons.push("Published catalogue project");
  return { score, reasons };
}

export interface CoachInput {
  enrolled: boolean;
  progress: ProgressSummary;
  readiness: ReturnType<typeof readinessChecks>;
  submissionStatus: string | null;
  verified: boolean;
  repositoryConnected: boolean;
}

/**
 * Rule-based coach (labelled simulation — deterministic rules over real
 * state, never an AI model and never presented as one).
 */
export function coachSuggestions(input: CoachInput): string[] {
  if (input.verified) {
    return ["Verified by review — add the evidence to your portfolio and pick a harder project next."];
  }
  if (!input.enrolled) {
    return ["Start the project to create your workspace, then work milestone by milestone."];
  }
  if (input.submissionStatus === "submitted" || input.submissionStatus === "under-review") {
    return ["Your submission is with a reviewer. Watch for feedback in the Reviews tab."];
  }
  if (input.submissionStatus === "changes-requested") {
    return ["A reviewer requested changes — read the feedback, fix, then submit a new revision."];
  }
  const out: string[] = [];
  if (input.progress.currentMilestone) {
    out.push(
      `Focus on milestone ${input.progress.currentMilestone.position}: ${input.progress.currentMilestone.title} (${input.progress.completedRequiredTasks}/${input.progress.totalRequiredTasks} required tasks done).`,
    );
  }
  if (!input.repositoryConnected) {
    out.push("Connect your GitHub repository early so submission is not blocked later.");
  }
  const missing = input.readiness.checks.filter((c) => !c.done);
  if (input.progress.pct === 100 && missing.length > 0) {
    out.push(
      `All required tasks are done — ${missing.length} submission check(s) remain: ${missing.map((c) => c.label).join(", ")}.`,
    );
  }
  if (input.readiness.ready) {
    out.push("All submission checks pass — submit for review. 100% progress becomes verified evidence only after a reviewer accepts.");
  }
  return out.slice(0, 3);
}

// ---------------------------------------------------------------------------
// Row shapes + serializers
// ---------------------------------------------------------------------------

const projectInclude = {
  technologies: {
    orderBy: { position: "asc" },
    include: { technology: true },
  },
  skills: { orderBy: { position: "asc" }, include: { skill: true } },
  milestones: {
    orderBy: { position: "asc" },
    include: { tasks: { orderBy: { position: "asc" } } },
  },
  resources: { orderBy: { position: "asc" } },
} satisfies Prisma.ProjectInclude;

type ProjectRow = Prisma.ProjectGetPayload<{ include: typeof projectInclude }>;
type EnrollmentRow = Prisma.ProjectEnrollmentGetPayload<Record<string, never>>;

function techNames(row: ProjectRow): string[] {
  return row.technologies.map((t) => t.technology.name);
}
function skillNames(row: ProjectRow, kind: string): string[] {
  return row.skills.filter((s) => s.kind === kind).map((s) => s.skill.name);
}

export interface ViewerState {
  saved: boolean;
  enrolled: boolean;
  enrollmentStatus: string | null;
  progress: ProgressSummary | null;
}

export function serializeProjectSummary(
  row: ProjectRow,
  viewer: ViewerState,
  recommendation: { score: number; reasons: string[] } | null,
) {
  const requiredTaskCount = row.milestones.reduce(
    (a, m) => a + m.tasks.filter((t) => t.required).length,
    0,
  );
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: row.description,
    category: row.category,
    level: row.level,
    mode: row.mode,
    status: row.status,
    visibility: row.visibility,
    isPersonal: row.ownerId !== null,
    featured: row.featured,
    estimatedHoursMin: row.estimatedHoursMin,
    estimatedHoursMax: row.estimatedHoursMax,
    technologies: techNames(row),
    skills: skillNames(row, "required"),
    prerequisiteSkills: skillNames(row, "prerequisite"),
    milestoneCount: row.milestones.length,
    taskCount: row.milestones.reduce((a, m) => a + m.tasks.length, 0),
    requiredTaskCount,
    saved: viewer.saved,
    enrolled: viewer.enrolled,
    enrollmentStatus: viewer.enrollmentStatus,
    progress: viewer.progress,
    recommendation,
    publishedAt: row.publishedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function serializeMilestones(
  row: ProjectRow,
  progressByTask: ReadonlyMap<string, { status: string; completedAt: Date | null }>,
) {
  const completedIds = new Set(
    [...progressByTask.entries()]
      .filter(([, v]) => v.status === "completed")
      .map(([k]) => k),
  );
  const progress = computeProgress(row.milestones, completedIds);
  return row.milestones.map((milestone) => {
    const required = milestone.tasks.filter((t) => t.required);
    const doneRequired = required.filter((t) => completedIds.has(t.id)).length;
    return {
      id: milestone.id,
      position: milestone.position,
      title: milestone.title,
      description: milestone.description,
      estimatedHours: milestone.estimatedHours,
      required: milestone.required,
      status: milestoneStatus(
        milestone,
        completedIds,
        progress.currentMilestone?.id ?? null,
      ),
      progress: {
        completedRequired: doneRequired,
        totalRequired: required.length,
        pct: required.length
          ? Math.round((doneRequired / required.length) * 100)
          : 0,
      },
      tasks: milestone.tasks.map((task) => ({
        id: task.id,
        position: task.position,
        title: task.title,
        description: task.description,
        required: task.required,
        progressStatus: progressByTask.get(task.id)?.status ?? "pending",
        completedAt: progressByTask.get(task.id)?.completedAt ?? null,
      })),
    };
  });
}

function serializeResources(row: ProjectRow) {
  return row.resources.map((r) => ({
    id: r.id,
    title: r.title,
    sourceLabel: r.sourceLabel,
    url: r.url,
    kind: r.kind,
    resourceId: r.resourceId,
    position: r.position,
  }));
}

async function viewerStates(
  userId: string | null,
  rows: ProjectRow[],
): Promise<Map<string, ViewerState>> {
  const out = new Map<string, ViewerState>();
  for (const row of rows) {
    out.set(row.id, {
      saved: false,
      enrolled: false,
      enrollmentStatus: null,
      progress: null,
    });
  }
  if (!userId || rows.length === 0) return out;
  const ids = rows.map((r) => r.id);
  const [saved, enrollments] = await Promise.all([
    db.savedProject.findMany({
      where: { userId, projectId: { in: ids } },
      select: { projectId: true },
    }),
    db.projectEnrollment.findMany({
      where: { userId, projectId: { in: ids } },
      include: {
        taskProgress: { select: { taskId: true, status: true } },
      },
    }),
  ]);
  for (const s of saved) {
    const state = out.get(s.projectId);
    if (state) state.saved = true;
  }
  const byId = new Map(rows.map((r) => [r.id, r]));
  for (const enrollment of enrollments) {
    const state = out.get(enrollment.projectId);
    const row = byId.get(enrollment.projectId);
    if (!state || !row) continue;
    state.enrolled = true;
    state.enrollmentStatus = enrollment.status;
    state.progress = computeProgress(
      row.milestones,
      new Set(
        enrollment.taskProgress
          .filter((t) => t.status === "completed")
          .map((t) => t.taskId),
      ),
    );
  }
  return out;
}

async function recommendationProfile(
  userId: string | null,
): Promise<RecommendationProfile> {
  const empty: RecommendationProfile = {
    technologies: new Set(),
    currentLevel: null,
    enrolledProjectIds: new Set(),
    completedProjectIds: new Set(),
  };
  if (!userId) return empty;
  const [enrollments, saved] = await Promise.all([
    db.projectEnrollment.findMany({
      where: { userId },
      include: {
        project: {
          include: {
            technologies: { include: { technology: true } },
          },
        },
      },
    }),
    db.savedProject.findMany({
      where: { userId },
      include: {
        project: {
          include: { technologies: { include: { technology: true } } },
        },
      },
    }),
  ]);
  const technologies = new Set<string>();
  let currentLevel: string | null = null;
  const enrolledProjectIds = new Set<string>();
  const completedProjectIds = new Set<string>();
  for (const e of enrollments) {
    enrolledProjectIds.add(e.projectId);
    if (e.status === "completed" || e.verifiedAt) {
      completedProjectIds.add(e.projectId);
    }
    for (const t of e.project.technologies) {
      technologies.add(t.technology.name.toLowerCase());
    }
    if (
      !currentLevel ||
      (LEVEL_ORDER[e.project.level] ?? 0) > (LEVEL_ORDER[currentLevel] ?? 0)
    ) {
      currentLevel = e.project.level;
    }
  }
  for (const s of saved) {
    for (const t of s.project.technologies) {
      technologies.add(t.technology.name.toLowerCase());
    }
  }
  return { technologies, currentLevel, enrolledProjectIds, completedProjectIds };
}

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

export interface CatalogueParams {
  q: string;
  tab: CatalogueTab;
  category?: string;
  level?: string;
  mode?: string;
  tech?: string;
  skill?: string;
  featured?: boolean;
  sort: "recommended" | "title" | "newest" | "hours";
  page: number;
  limit: number;
}

function visibleWhere(userId: string | null): Prisma.ProjectWhereInput {
  // Published public projects for everyone; own private/personal projects
  // only for their owner. Draft/archived catalogue rows never leak.
  return {
    OR: [
      { status: "published", visibility: "public" },
      ...(userId ? [{ ownerId: userId }] : []),
    ],
  };
}

export async function listProjects(
  params: CatalogueParams,
  userId: string | null,
) {
  const where: Prisma.ProjectWhereInput = { ...visibleWhere(userId) };
  if (params.category) where.category = params.category;
  if (params.level) where.level = params.level;
  if (params.mode) where.mode = params.mode;
  if (params.featured !== undefined) where.featured = params.featured;
  if (params.tab === "guided") where.mode = "guided";
  if (params.tab === "independent") where.mode = "independent";
  if (params.tech) {
    where.technologies = {
      some: { technology: { name: { equals: params.tech, mode: "insensitive" } } },
    };
  }
  if (params.skill) {
    where.skills = {
      some: { skill: { name: { equals: params.skill, mode: "insensitive" } } },
    };
  }
  if (params.q) {
    const q = params.q;
    where.AND = [
      {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { summary: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
          { category: { contains: q, mode: "insensitive" } },
          {
            technologies: {
              some: { technology: { name: { contains: q, mode: "insensitive" } } },
            },
          },
          {
            skills: {
              some: { skill: { name: { contains: q, mode: "insensitive" } } },
            },
          },
        ],
      },
    ];
  }
  if (params.tab === "mine" && userId) {
    where.enrollments = { some: { userId, status: { not: "archived" } } };
  }
  if (params.tab === "saved" && userId) {
    where.savedBy = { some: { userId } };
  }
  if (params.tab === "completed" && userId) {
    where.enrollments = { some: { userId, status: "completed" } };
  }

  const [rows, counts, profile] = await Promise.all([
    db.project.findMany({
      where,
      include: projectInclude,
      orderBy: [{ featured: "desc" }, { title: "asc" }],
      take: 200,
    }),
    catalogueCounts(userId),
    recommendationProfile(userId),
  ]);

  const states = await viewerStates(userId, rows);
  let items = rows.map((row) => {
    const rec = recommendationScore(
      {
        id: row.id,
        level: row.level,
        featured: row.featured,
        technologies: techNames(row),
      },
      profile,
    );
    return serializeProjectSummary(row, states.get(row.id)!, rec);
  });
  if (params.tab === "recommended") {
    items = items.filter((i) => !i.enrolled && i.visibility === "public");
  }
  const byTitle = (a: (typeof items)[number], b: (typeof items)[number]) =>
    a.title.localeCompare(b.title);
  if (params.sort === "title") items.sort(byTitle);
  else if (params.sort === "newest") {
    items.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
        byTitle(a, b),
    );
  } else if (params.sort === "hours") {
    items.sort(
      (a, b) =>
        (a.estimatedHoursMin ?? 999) - (b.estimatedHoursMin ?? 999) ||
        byTitle(a, b),
    );
  } else {
    items.sort(
      (a, b) =>
        (b.recommendation?.score ?? 0) - (a.recommendation?.score ?? 0) ||
        byTitle(a, b),
    );
  }
  const total = items.length;
  const start = (params.page - 1) * params.limit;
  return {
    items: items.slice(start, start + params.limit),
    counts,
    meta: {
      total,
      page: params.page,
      limit: params.limit,
      pageCount: Math.max(1, Math.ceil(total / params.limit)),
      hasMore: start + params.limit < total,
    },
  };
}

export async function catalogueCounts(userId: string | null) {
  const published = { status: "published", visibility: "public" } as const;
  const [all, guided, independent, mine, saved, completed, verified] =
    await Promise.all([
      db.project.count({ where: published }),
      db.project.count({ where: { ...published, mode: "guided" } }),
      db.project.count({ where: { ...published, mode: "independent" } }),
      userId
        ? db.projectEnrollment.count({
            where: { userId, status: { not: "archived" } },
          })
        : Promise.resolve(0),
      userId
        ? db.savedProject.count({ where: { userId } })
        : Promise.resolve(0),
      userId
        ? db.projectEnrollment.count({ where: { userId, status: "completed" } })
        : Promise.resolve(0),
      userId
        ? db.projectEnrollment.count({
            where: { userId, verifiedAt: { not: null } },
          })
        : Promise.resolve(0),
    ]);
  const active = userId
    ? await db.projectEnrollment.count({
        where: { userId, status: "active" },
      })
    : 0;
  return { all, guided, independent, mine, saved, completed, verified, active };
}

export async function projectCategories() {
  const [categories, technologies, skills] = await Promise.all([
    db.project.groupBy({
      by: ["category"],
      where: { status: "published", visibility: "public" },
      _count: { _all: true },
      orderBy: { category: "asc" },
    }),
    db.technology.findMany({
      where: {
        projects: {
          some: { project: { status: "published", visibility: "public" } },
        },
      },
      select: { name: true, _count: { select: { projects: true } } },
      orderBy: { name: "asc" },
    }),
    db.skill.findMany({
      where: {
        projects: {
          some: { project: { status: "published", visibility: "public" } },
        },
      },
      select: { name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return {
    categories: categories.map((c) => ({
      name: c.category,
      count: c._count._all,
    })),
    technologies: technologies.map((t) => ({
      name: t.name,
      count: t._count.projects,
    })),
    skills: skills.map((s) => s.name),
    levels: [...PROJECT_LEVELS],
    modes: [...PROJECT_MODES],
  };
}

export async function recommendations(userId: string | null, limit: number) {
  const [rows, profile] = await Promise.all([
    db.project.findMany({
      where: { status: "published", visibility: "public" },
      include: projectInclude,
      orderBy: { title: "asc" },
      take: 200,
    }),
    recommendationProfile(userId),
  ]);
  const states = await viewerStates(userId, rows);
  const items = rows
    .map((row) => {
      const rec = recommendationScore(
        {
          id: row.id,
          level: row.level,
          featured: row.featured,
          technologies: techNames(row),
        },
        profile,
      );
      return serializeProjectSummary(row, states.get(row.id)!, rec);
    })
    .filter((i) => !i.enrolled)
    .sort(
      (a, b) =>
        (b.recommendation?.score ?? 0) - (a.recommendation?.score ?? 0) ||
        a.title.localeCompare(b.title),
    )
    .slice(0, limit);
  return {
    items,
    method:
      "Deterministic rule-based scoring (technology overlap, level fit, featured). Not AI.",
  };
}

export async function findVisibleProject(
  idOrSlug: string,
  userId: string | null,
): Promise<ProjectRow> {
  const row = await db.project.findFirst({
    where: {
      AND: [
        { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
        visibleWhere(userId),
      ],
    },
    include: projectInclude,
  });
  if (!row) throw new NotFoundError("PROJECT_NOT_FOUND", "Project not found.");
  return row;
}

export async function projectDetail(idOrSlug: string, userId: string | null) {
  const row = await findVisibleProject(idOrSlug, userId);
  const states = await viewerStates(userId, [row]);
  const profile = await recommendationProfile(userId);
  const rec = recommendationScore(
    {
      id: row.id,
      level: row.level,
      featured: row.featured,
      technologies: techNames(row),
    },
    profile,
  );
  const enrollment = userId
    ? await db.projectEnrollment.findUnique({
        where: { userId_projectId: { userId, projectId: row.id } },
        include: { taskProgress: true },
      })
    : null;
  const progressByTask = new Map(
    (enrollment?.taskProgress ?? []).map((t) => [
      t.taskId,
      { status: t.status, completedAt: t.completedAt },
    ]),
  );
  return {
    ...serializeProjectSummary(row, states.get(row.id)!, rec),
    functionalRequirements: row.functionalRequirements,
    nonFunctionalRequirements: row.nonFunctionalRequirements,
    architecture: row.architecture,
    milestones: serializeMilestones(row, progressByTask),
    resources: serializeResources(row),
  };
}

export async function saveProject(userId: string, idOrSlug: string) {
  const row = await findVisibleProject(idOrSlug, userId);
  if (row.visibility !== "public" && row.ownerId !== userId) {
    throw new NotFoundError("PROJECT_NOT_FOUND", "Project not found.");
  }
  const saved = await db.savedProject.upsert({
    where: { userId_projectId: { userId, projectId: row.id } },
    update: {},
    create: { userId, projectId: row.id },
  });
  return { projectId: row.id, saved: true, savedAt: saved.createdAt };
}

export async function unsaveProject(userId: string, idOrSlug: string) {
  const row = await findVisibleProject(idOrSlug, userId);
  await db.savedProject.deleteMany({
    where: { userId, projectId: row.id },
  });
  return { projectId: row.id, saved: false };
}

export async function savedProjects(userId: string, page: number, limit: number) {
  const [saved, total] = await Promise.all([
    db.savedProject.findMany({
      where: { userId },
      include: { project: { include: projectInclude } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.savedProject.count({ where: { userId } }),
  ]);
  const rows = saved.map((s) => s.project);
  const states = await viewerStates(userId, rows);
  return {
    items: rows.map((row) =>
      serializeProjectSummary(row, states.get(row.id)!, null),
    ),
    meta: {
      total,
      page,
      limit,
      pageCount: Math.max(1, Math.ceil(total / limit)),
      hasMore: page * limit < total,
    },
  };
}

// ---------------------------------------------------------------------------
// Enrollment + workspace
// ---------------------------------------------------------------------------

async function createInitialProgress(
  tx: DbLike,
  enrollmentId: string,
  row: ProjectRow,
) {
  const taskIds = row.milestones.flatMap((m) => m.tasks.map((t) => t.id));
  if (taskIds.length === 0) return;
  await tx.projectTaskProgress.createMany({
    data: taskIds.map((taskId) => ({ enrollmentId, taskId, status: "pending" })),
    skipDuplicates: true,
  });
}

/**
 * Enroll (duplicate-safe): an existing enrollment is returned as-is;
 * archived/paused enrollments reactivate with progress preserved.
 */
export async function enroll(userId: string, idOrSlug: string) {
  const row = await findVisibleProject(idOrSlug, userId);
  if (row.status !== "published" && row.ownerId !== userId) {
    throw new ConflictError(
      "PROJECT_NOT_PUBLISHED",
      "This project is not published yet.",
    );
  }
  try {
    const result = await db.$transaction(async (tx) => {
      const existing = await tx.projectEnrollment.findUnique({
        where: { userId_projectId: { userId, projectId: row.id } },
      });
      if (existing) {
        const reactivated =
          existing.status === "archived" || existing.status === "paused";
        const enrollment = reactivated
          ? await tx.projectEnrollment.update({
              where: { id: existing.id },
              data: { status: "active", lastActivityAt: new Date() },
            })
          : existing;
        await createInitialProgress(tx, enrollment.id, row);
        return { enrollment, created: false, reactivated };
      }
      const enrollment = await tx.projectEnrollment.create({
        data: { userId, projectId: row.id, status: "active" },
      });
      await createInitialProgress(tx, enrollment.id, row);
      await recordActivity(tx, {
        userId,
        type: "project_enrolled",
        entityType: "project_enrollment",
        entityId: enrollment.id,
        title: row.title,
        idempotencyKey: `project_enrolled:${row.id}`,
        occurredAt: enrollment.createdAt,
        metadata: { projectId: row.id, slug: row.slug, enrollmentId: enrollment.id },
      });
      await evaluateAchievements(tx, userId);
      return { enrollment, created: true, reactivated: false };
    });
    return { ...result, project: row };
  } catch (err) {
    if (isUniqueViolation(err)) {
      // Concurrent enroll race: the unique (user,project) row now exists.
      const enrollment = await db.projectEnrollment.findUniqueOrThrow({
        where: { userId_projectId: { userId, projectId: row.id } },
      });
      return { enrollment, created: false, reactivated: false, project: row };
    }
    throw err;
  }
}

export function serializeEnrollment(
  enrollment: EnrollmentRow,
  row: ProjectRow,
  viewer: ViewerState,
) {
  return {
    id: enrollment.id,
    projectId: enrollment.projectId,
    slug: row.slug,
    status: enrollment.status,
    repositoryUrl: enrollment.repositoryUrl,
    repositoryBranch: enrollment.repositoryBranch,
    repositoryFullName: enrollment.repositoryUrl
      ? githubFullName(enrollment.repositoryUrl)
      : null,
    deploymentUrl: enrollment.deploymentUrl,
    readmeUrl: enrollment.readmeUrl,
    summary: enrollment.summary,
    startedAt: enrollment.startedAt,
    lastActivityAt: enrollment.lastActivityAt,
    completedAt: enrollment.completedAt,
    verifiedAt: enrollment.verifiedAt,
    verified: enrollment.verifiedAt !== null,
    createdAt: enrollment.createdAt,
    updatedAt: enrollment.updatedAt,
    project: serializeProjectSummary(row, viewer, null),
    progress: viewer.progress,
  };
}

export async function myProjects(
  userId: string,
  status: string | undefined,
  page: number,
  limit: number,
) {
  const where: Prisma.ProjectEnrollmentWhereInput = {
    userId,
    ...(status ? { status } : {}),
  };
  const [enrollments, total] = await Promise.all([
    db.projectEnrollment.findMany({
      where,
      include: { project: { include: projectInclude } },
      orderBy: { lastActivityAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.projectEnrollment.count({ where }),
  ]);
  const rows = enrollments.map((e) => e.project);
  const states = await viewerStates(userId, rows);
  return {
    items: enrollments.map((e) =>
      serializeEnrollment(e, e.project, states.get(e.projectId)!),
    ),
    counts: await catalogueCounts(userId),
    meta: {
      total,
      page,
      limit,
      pageCount: Math.max(1, Math.ceil(total / limit)),
      hasMore: page * limit < total,
    },
  };
}

export async function findOwnEnrollment(userId: string, idOrSlug: string) {
  const row = await findVisibleProject(idOrSlug, userId);
  const enrollment = await db.projectEnrollment.findUnique({
    where: { userId_projectId: { userId, projectId: row.id } },
  });
  if (!enrollment) {
    throw new NotFoundError(
      "ENROLLMENT_NOT_FOUND",
      "You are not enrolled in this project.",
    );
  }
  return { row, enrollment };
}

export interface EnrollmentPatch {
  status?: string;
  repositoryUrl?: string | null;
  repositoryBranch?: string | null;
  deploymentUrl?: string | null;
  readmeUrl?: string | null;
  summary?: string | null;
}

export function validateEnrollmentUrls(patch: EnrollmentPatch): void {
  if (
    patch.repositoryUrl !== undefined &&
    patch.repositoryUrl !== null &&
    !isGithubRepoUrl(patch.repositoryUrl)
  ) {
    throw new ValidationError(
      "INVALID_REPOSITORY_URL",
      "Repository URL must look like https://github.com/owner/repo.",
    );
  }
  for (const [field, value] of [
    ["deploymentUrl", patch.deploymentUrl],
    ["readmeUrl", patch.readmeUrl],
  ] as const) {
    if (value !== undefined && value !== null && !isSafeExternalUrl(value)) {
      throw new ValidationError(
        "INVALID_URL",
        `${field} must be a safe public http(s) URL.`,
      );
    }
  }
}

export async function patchEnrollment(
  userId: string,
  idOrSlug: string,
  patch: EnrollmentPatch,
) {
  validateEnrollmentUrls(patch);
  const { row, enrollment } = await findOwnEnrollment(userId, idOrSlug);
  if (
    patch.status !== undefined &&
    !enrollmentTransitionAllowed(enrollment.status, patch.status)
  ) {
    throw new ConflictError(
      "INVALID_TRANSITION",
      `Cannot move a ${enrollment.status} project to ${patch.status}.`,
      { from: enrollment.status, to: patch.status },
    );
  }
  const updated = await db.projectEnrollment.update({
    where: { id: enrollment.id },
    data: {
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.repositoryUrl !== undefined
        ? { repositoryUrl: patch.repositoryUrl }
        : {}),
      ...(patch.repositoryBranch !== undefined
        ? { repositoryBranch: patch.repositoryBranch }
        : {}),
      ...(patch.deploymentUrl !== undefined
        ? { deploymentUrl: patch.deploymentUrl }
        : {}),
      ...(patch.readmeUrl !== undefined ? { readmeUrl: patch.readmeUrl } : {}),
      ...(patch.summary !== undefined
        ? { summary: patch.summary ? sanitizeString(patch.summary) : null }
        : {}),
      lastActivityAt: new Date(),
    },
  });
  const states = await viewerStates(userId, [row]);
  return serializeEnrollment(updated, row, states.get(row.id)!);
}

/** Submission states that lock task progress (integrity of reviewed work). */
export const PROGRESS_LOCKED_STATES = ["submitted", "under-review", "accepted"];

export async function setTaskProgress(
  userId: string,
  idOrSlug: string,
  taskId: string,
  status: string,
) {
  const { row, enrollment } = await findOwnEnrollment(userId, idOrSlug);
  const milestone = row.milestones.find((m) =>
    m.tasks.some((t) => t.id === taskId),
  );
  if (!milestone) {
    throw new NotFoundError("TASK_NOT_FOUND", "Project task not found.");
  }
  if (enrollment.status === "completed" || enrollment.verifiedAt) {
    throw new ConflictError(
      "PROJECT_VERIFIED",
      "Verified projects are locked; progress can no longer change.",
    );
  }
  const submission = await db.submission.findUnique({
    where: { projectEnrollmentId: enrollment.id },
    select: { status: true },
  });
  if (submission && PROGRESS_LOCKED_STATES.includes(submission.status)) {
    throw new ConflictError(
      "SUBMISSION_LOCKED",
      "Progress is locked while your submission is under review.",
      { submissionStatus: submission.status },
    );
  }
  const task = milestone.tasks.find((t) => t.id === taskId)!;
  const result = await db.$transaction(async (tx) => {
    const before = await tx.projectTaskProgress.findUnique({
      where: { enrollmentId_taskId: { enrollmentId: enrollment.id, taskId } },
    });
    const progress = await tx.projectTaskProgress.upsert({
      where: { enrollmentId_taskId: { enrollmentId: enrollment.id, taskId } },
      update: {
        status,
        completedAt:
          status === "completed"
            ? (before?.status === "completed" && before.completedAt
                ? before.completedAt
                : new Date())
            : null,
      },
      create: {
        enrollmentId: enrollment.id,
        taskId,
        status,
        completedAt: status === "completed" ? new Date() : null,
      },
    });
    await tx.projectEnrollment.update({
      where: { id: enrollment.id },
      data: { lastActivityAt: new Date() },
    });
    const all = await tx.projectTaskProgress.findMany({
      where: { enrollmentId: enrollment.id, status: "completed" },
      select: { taskId: true },
    });
    const completedIds = new Set(all.map((t) => t.taskId));
    const summary = computeProgress(row.milestones, completedIds);
    if (status === "completed" && before?.status !== "completed") {
      await recordActivity(tx, {
        userId,
        type: "project_task_completed",
        entityType: "project_enrollment",
        entityId: enrollment.id,
        title: task.title,
        idempotencyKey: `project_task_completed:${enrollment.id}:${taskId}:${progress.completedAt?.getTime() ?? Date.now()}`,
        occurredAt: progress.completedAt ?? new Date(),
        metadata: {
          projectId: row.id,
          slug: row.slug,
          enrollmentId: enrollment.id,
          taskId,
          milestoneId: milestone.id,
        },
      });
      const required = milestone.tasks.filter((t) => t.required);
      if (required.every((t) => completedIds.has(t.id))) {
        await recordActivity(tx, {
          userId,
          type: "project_milestone_completed",
          entityType: "project_enrollment",
          entityId: enrollment.id,
          title: milestone.title,
          idempotencyKey: `project_milestone_completed:${enrollment.id}:${milestone.id}`,
          metadata: {
            projectId: row.id,
            slug: row.slug,
            enrollmentId: enrollment.id,
            milestoneId: milestone.id,
          },
        });
      }
    }
    return { progress, summary };
  });
  return {
    taskId,
    status: result.progress.status,
    completedAt: result.progress.completedAt,
    progress: result.summary,
  };
}

// ---------------------------------------------------------------------------
// Workspace items (notes / test cases / deliverables / ADRs / custom tasks)
// ---------------------------------------------------------------------------

export interface WorkspaceItemInput {
  kind: string;
  title: string;
  body?: string | null;
  url?: string | null;
  status?: string;
}

function validateItemUrl(url: string | null | undefined): void {
  if (url !== undefined && url !== null && !isSafeExternalUrl(url)) {
    throw new ValidationError(
      "INVALID_URL",
      "URL must be a safe public http(s) URL.",
    );
  }
}

export async function listWorkspaceItems(
  userId: string,
  idOrSlug: string,
  kind: string | undefined,
) {
  const { enrollment } = await findOwnEnrollment(userId, idOrSlug);
  const items = await db.projectWorkspaceItem.findMany({
    where: { enrollmentId: enrollment.id, ...(kind ? { kind } : {}) },
    orderBy: [{ kind: "asc" }, { position: "asc" }, { createdAt: "asc" }],
    take: 500,
  });
  return { items };
}

export async function createWorkspaceItem(
  userId: string,
  idOrSlug: string,
  input: WorkspaceItemInput,
) {
  validateItemUrl(input.url);
  const { row, enrollment } = await findOwnEnrollment(userId, idOrSlug);
  const count = await db.projectWorkspaceItem.count({
    where: { enrollmentId: enrollment.id, kind: input.kind },
  });
  const item = await db.$transaction(async (tx) => {
    const created = await tx.projectWorkspaceItem.create({
      data: {
        enrollmentId: enrollment.id,
        kind: input.kind,
        title: sanitizeString(input.title.trim()),
        body: input.body ? sanitizeString(input.body) : null,
        url: input.url ?? null,
        status: input.status ?? "open",
        position: count,
      },
    });
    await tx.projectEnrollment.update({
      where: { id: enrollment.id },
      data: { lastActivityAt: new Date() },
    });
    return created;
  });
  void row;
  return item;
}

export async function patchWorkspaceItem(
  userId: string,
  idOrSlug: string,
  itemId: string,
  patch: Partial<WorkspaceItemInput>,
) {
  validateItemUrl(patch.url);
  const { enrollment } = await findOwnEnrollment(userId, idOrSlug);
  const existing = await db.projectWorkspaceItem.findFirst({
    where: { id: itemId, enrollmentId: enrollment.id },
  });
  if (!existing) {
    throw new NotFoundError("ITEM_NOT_FOUND", "Workspace item not found.");
  }
  return db.projectWorkspaceItem.update({
    where: { id: existing.id },
    data: {
      ...(patch.title !== undefined
        ? { title: sanitizeString(patch.title.trim()) }
        : {}),
      ...(patch.body !== undefined
        ? { body: patch.body ? sanitizeString(patch.body) : null }
        : {}),
      ...(patch.url !== undefined ? { url: patch.url } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
    },
  });
}

export async function deleteWorkspaceItem(
  userId: string,
  idOrSlug: string,
  itemId: string,
) {
  const { enrollment } = await findOwnEnrollment(userId, idOrSlug);
  const deleted = await db.projectWorkspaceItem.deleteMany({
    where: { id: itemId, enrollmentId: enrollment.id },
  });
  if (deleted.count === 0) {
    throw new NotFoundError("ITEM_NOT_FOUND", "Workspace item not found.");
  }
}

// ---------------------------------------------------------------------------
// Repository + activity + personal projects
// ---------------------------------------------------------------------------

export async function repositoryView(userId: string, idOrSlug: string) {
  const { enrollment } = await findOwnEnrollment(userId, idOrSlug);
  return {
    connected: Boolean(enrollment.repositoryUrl),
    repositoryUrl: enrollment.repositoryUrl,
    fullName: enrollment.repositoryUrl
      ? githubFullName(enrollment.repositoryUrl)
      : null,
    branch: enrollment.repositoryBranch ?? "main",
    deploymentUrl: enrollment.deploymentUrl,
    readmeUrl: enrollment.readmeUrl,
    // No GitHub integration exists: commit/branch/PR stats are explicitly
    // unavailable rather than fabricated.
    statsAvailable: false,
    statsNote:
      "Repository statistics are not synced — no GitHub integration is connected. Only the URL you saved is stored.",
  };
}

export async function projectActivity(
  userId: string,
  idOrSlug: string,
  limit: number,
) {
  const { row, enrollment } = await findOwnEnrollment(userId, idOrSlug);
  const [activities, submission] = await Promise.all([
    db.learningActivity.findMany({
      where: {
        userId,
        metadata: { path: ["projectId"], equals: row.id },
      },
      orderBy: { occurredAt: "desc" },
      take: limit,
    }),
    db.submission.findUnique({
      where: { projectEnrollmentId: enrollment.id },
      include: {
        revisions: { orderBy: { n: "desc" } },
        feedback: { where: { visibility: "published" }, orderBy: { createdAt: "desc" } },
      },
    }),
  ]);
  const items = [
    ...activities.map((a) => ({
      id: a.id,
      kind: "activity" as const,
      type: a.type,
      title: a.title ?? a.type,
      occurredAt: a.occurredAt,
    })),
    ...(submission?.revisions ?? []).map((r) => ({
      id: r.id,
      kind: "revision" as const,
      type: "submission_revision",
      title: `Submitted revision ${r.n} for review`,
      occurredAt: r.createdAt,
    })),
    ...(submission?.feedback ?? []).map((f) => ({
      id: f.id,
      kind: "feedback" as const,
      type: "review_feedback",
      title: `Reviewer feedback (${f.category})`,
      occurredAt: f.createdAt,
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
    )
    .slice(0, limit);
  return { items };
}

export interface PersonalProjectInput {
  title: string;
  description?: string;
  category?: string;
  level?: string;
  mode?: string;
  technologies?: string[];
}

export async function createPersonalProject(
  userId: string,
  input: PersonalProjectInput,
) {
  const base = slugify(input.title).slice(0, 48) || "personal-project";
  const suffix = Math.random().toString(36).slice(2, 8);
  const slug = `personal-${base}-${suffix}`;
  const row = await db.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        id: slug,
        slug,
        title: sanitizeString(input.title.trim()),
        summary: sanitizeString(
          (input.description ?? "Personal project created by you.").trim(),
        ).slice(0, 280),
        description: sanitizeString(
          (input.description ?? "Personal project created by you.").trim(),
        ),
        category: input.category ?? "Full Stack",
        level: input.level ?? "intermediate",
        mode: input.mode ?? "independent",
        status: "published",
        visibility: "private",
        ownerId: userId,
        estimatedHoursMin: 8,
        estimatedHoursMax: 12,
        functionalRequirements: PERSONAL_PROJECT_REQUIREMENTS.functional,
        nonFunctionalRequirements: PERSONAL_PROJECT_REQUIREMENTS.nonFunctional,
        publishedAt: new Date(),
      },
    });
    for (const [i, name] of (input.technologies ?? ["React", "TypeScript"]).entries()) {
      const techId = slugify(name);
      if (!techId) continue;
      await tx.technology.upsert({
        where: { id: techId },
        update: { slug: techId, name },
        create: { id: techId, slug: techId, name },
      });
      await tx.projectTechnology.create({
        data: { projectId: project.id, technologyId: techId, position: i },
      });
    }
    for (const [mi, milestone] of PERSONAL_PROJECT_MILESTONES.entries()) {
      const milestoneId = `${slug}-m${String(mi + 1).padStart(2, "0")}`;
      await tx.projectMilestone.create({
        data: {
          id: milestoneId,
          projectId: project.id,
          position: mi + 1,
          title: milestone.title,
          description: milestone.description,
          estimatedHours: milestone.estimatedHours,
          required: true,
        },
      });
      for (const [ti, title] of milestone.tasks.entries()) {
        await tx.projectTask.create({
          data: {
            id: `${milestoneId}-t${String(ti + 1).padStart(2, "0")}`,
            milestoneId,
            position: ti + 1,
            title,
            required: true,
          },
        });
      }
    }
    return project;
  });
  const enrolled = await enroll(userId, row.id);
  const detail = await projectDetail(row.id, userId);
  return { project: detail, enrollmentId: enrolled.enrollment.id };
}

// ---------------------------------------------------------------------------
// Workspace aggregate (P16) + readiness
// ---------------------------------------------------------------------------

export async function readinessFor(
  row: ProjectRow,
  enrollment: EnrollmentRow,
  candidate?: {
    repositoryUrl?: string | null;
    deploymentUrl?: string | null;
    readmeUrl?: string | null;
    summary?: string | null;
  },
) {
  const [progressRows, items, submission] = await Promise.all([
    db.projectTaskProgress.findMany({
      where: { enrollmentId: enrollment.id, status: "completed" },
      select: { taskId: true },
    }),
    db.projectWorkspaceItem.findMany({
      where: { enrollmentId: enrollment.id },
      select: { kind: true, status: true },
    }),
    db.submission.findUnique({
      where: { projectEnrollmentId: enrollment.id },
      include: { revisions: { orderBy: { n: "desc" }, take: 1 } },
    }),
  ]);
  const progress = computeProgress(
    row.milestones,
    new Set(progressRows.map((t) => t.taskId)),
  );
  const testCases = items.filter((i) => i.kind === "test_case");
  const lastRevision = submission?.revisions[0];
  const readiness = readinessChecks({
    hasRequirements: row.functionalRequirements.length > 0,
    repositoryUrl: candidate?.repositoryUrl ?? enrollment.repositoryUrl,
    hasArchitecture:
      row.architecture !== null ||
      items.some((i) => i.kind === "architecture_decision"),
    requiredTasksComplete:
      progress.totalRequiredTasks > 0 &&
      progress.completedRequiredTasks === progress.totalRequiredTasks,
    testCasesTotal: testCases.length,
    testCasesPassed: testCases.filter((i) => i.status === "passed").length,
    readmeUrl: candidate?.readmeUrl ?? enrollment.readmeUrl ?? lastRevision?.readmeUrl ?? null,
    deploymentUrl:
      candidate?.deploymentUrl ?? enrollment.deploymentUrl ?? lastRevision?.deploymentUrl ?? null,
    summary: candidate?.summary ?? enrollment.summary ?? lastRevision?.summary ?? null,
  });
  return { readiness, progress };
}

export function serializeSubmission(submission: {
  id: string;
  status: string;
  reviewerId: string | null;
  criteria: boolean[];
  createdAt: Date;
  updatedAt: Date;
  revisions: {
    id: string;
    n: number;
    prUrl: string | null;
    repositoryUrl: string | null;
    deploymentUrl: string | null;
    readmeUrl: string | null;
    summary: string;
    artifacts: string;
    acSelf: number;
    createdAt: Date;
  }[];
  feedback: {
    id: string;
    authorId: string;
    category: string;
    text: string;
    response: string | null;
    resolved: boolean;
    createdAt: Date;
  }[];
  evidence: {
    id: string;
    projectId: string | null;
    revision: number;
    reviewerName: string;
    criteriaPassed: number;
    visibility: string;
    createdAt: Date;
  } | null;
} | null) {
  if (!submission) return null;
  return {
    id: submission.id,
    status: submission.status,
    reviewerId: submission.reviewerId,
    criteria: submission.criteria,
    criteriaPassed: submission.criteria.filter(Boolean).length,
    createdAt: submission.createdAt,
    updatedAt: submission.updatedAt,
    revisions: submission.revisions.map((r) => ({
      id: r.id,
      n: r.n,
      prUrl: r.prUrl,
      repositoryUrl: r.repositoryUrl,
      deploymentUrl: r.deploymentUrl,
      readmeUrl: r.readmeUrl,
      summary: r.summary,
      artifacts: r.artifacts,
      acSelf: r.acSelf,
      createdAt: r.createdAt,
    })),
    feedback: submission.feedback.map((f) => ({
      id: f.id,
      authorId: f.authorId,
      category: f.category,
      text: f.text,
      response: f.response,
      resolved: f.resolved,
      createdAt: f.createdAt,
    })),
    evidence: submission.evidence
      ? {
          id: submission.evidence.id,
          projectId: submission.evidence.projectId,
          revision: submission.evidence.revision,
          reviewerName: submission.evidence.reviewerName,
          criteriaPassed: submission.evidence.criteriaPassed,
          visibility: submission.evidence.visibility,
          createdAt: submission.evidence.createdAt,
        }
      : null,
    verified: submission.status === "accepted" && submission.evidence !== null,
  };
}

export async function workspace(idOrSlug: string, userId: string | null) {
  const row = await findVisibleProject(idOrSlug, userId);
  const states = await viewerStates(userId, [row]);
  const profile = await recommendationProfile(userId);
  const rec = recommendationScore(
    { id: row.id, level: row.level, featured: row.featured, technologies: techNames(row) },
    profile,
  );
  const enrollment = userId
    ? await db.projectEnrollment.findUnique({
        where: { userId_projectId: { userId, projectId: row.id } },
      })
    : null;

  if (!enrollment) {
    // Guest / not-enrolled public preview: real project content, zero
    // progress, no invented workspace state.
    const progress = computeProgress(row.milestones, new Set());
    const readiness = readinessChecks({
      hasRequirements: row.functionalRequirements.length > 0,
      repositoryUrl: null,
      hasArchitecture: row.architecture !== null,
      requiredTasksComplete: false,
      testCasesTotal: 0,
      testCasesPassed: 0,
      readmeUrl: null,
      deploymentUrl: null,
      summary: null,
    });
    return {
      project: {
        ...serializeProjectSummary(row, states.get(row.id)!, rec),
        functionalRequirements: row.functionalRequirements,
        nonFunctionalRequirements: row.nonFunctionalRequirements,
        architecture: row.architecture,
      },
      viewer: { signedIn: Boolean(userId), enrolled: false, isOwner: row.ownerId === userId },
      enrollment: null,
      milestones: serializeMilestones(row, new Map()),
      progress: {
        ...progress,
        submissionStatus: null,
        verified: false,
        evidenceId: null,
        note: "Progress is not verified evidence; verification requires reviewer acceptance.",
      },
      readiness,
      submission: null,
      repository: {
        connected: false,
        repositoryUrl: null,
        fullName: null,
        branch: "main",
        deploymentUrl: null,
        readmeUrl: null,
        statsAvailable: false,
        statsNote:
          "Repository statistics are not synced — no GitHub integration is connected.",
      },
      items: { note: [], test_case: [], deliverable: [], architecture_decision: [], custom_task: [] },
      activity: [],
      resources: serializeResources(row),
      coach: {
        label: "Rule-based coach (simulation — not AI)",
        suggestions: coachSuggestions({
          enrolled: false,
          progress,
          readiness,
          submissionStatus: null,
          verified: false,
          repositoryConnected: false,
        }),
      },
      recordedTime: {
        available: false,
        note: "Project time is not tracked yet — estimated hours are shown instead of invented recorded time.",
      },
    };
  }

  const [progressRows, items, submission, activity] = await Promise.all([
    db.projectTaskProgress.findMany({ where: { enrollmentId: enrollment.id } }),
    db.projectWorkspaceItem.findMany({
      where: { enrollmentId: enrollment.id },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      take: 500,
    }),
    db.submission.findUnique({
      where: { projectEnrollmentId: enrollment.id },
      include: {
        revisions: { orderBy: { n: "asc" } },
        feedback: { where: { visibility: "published" }, orderBy: { createdAt: "asc" } },
        evidence: true,
      },
    }),
    projectActivity(userId!, row.id, 20),
  ]);
  const progressByTask = new Map(
    progressRows.map((t) => [t.taskId, { status: t.status, completedAt: t.completedAt }]),
  );
  const { readiness, progress } = await readinessFor(row, enrollment);
  const grouped: Record<string, typeof items> = {
    note: [],
    test_case: [],
    deliverable: [],
    architecture_decision: [],
    custom_task: [],
  };
  for (const item of items) (grouped[item.kind] ??= []).push(item);
  const verified = enrollment.verifiedAt !== null && submission?.evidence != null;
  return {
    project: {
      ...serializeProjectSummary(row, states.get(row.id)!, rec),
      functionalRequirements: row.functionalRequirements,
      nonFunctionalRequirements: row.nonFunctionalRequirements,
      architecture: row.architecture,
    },
    viewer: { signedIn: true, enrolled: true, isOwner: row.ownerId === userId },
    enrollment: serializeEnrollment(enrollment, row, states.get(row.id)!),
    milestones: serializeMilestones(row, progressByTask),
    progress: {
      ...progress,
      submissionStatus: submission?.status ?? null,
      verified,
      evidenceId: submission?.evidence?.id ?? null,
      note: "Progress is not verified evidence; verification requires reviewer acceptance.",
    },
    readiness,
    submission: serializeSubmission(submission),
    repository: await repositoryView(userId!, row.id),
    items: grouped,
    activity: activity.items,
    resources: serializeResources(row),
    coach: {
      label: "Rule-based coach (simulation — not AI)",
      suggestions: coachSuggestions({
        enrolled: true,
        progress,
        readiness,
        submissionStatus: submission?.status ?? null,
        verified,
        repositoryConnected: Boolean(enrollment.repositoryUrl),
      }),
    },
    recordedTime: {
      available: false,
      note: "Project time is not tracked yet — estimated hours are shown instead of invented recorded time.",
    },
  };
}

export async function coach(userId: string, idOrSlug: string) {
  const { row, enrollment } = await findOwnEnrollment(userId, idOrSlug);
  const { readiness, progress } = await readinessFor(row, enrollment);
  const submission = await db.submission.findUnique({
    where: { projectEnrollmentId: enrollment.id },
    select: { status: true },
  });
  return {
    label: "Rule-based coach (simulation — not AI)",
    method: "Deterministic rules over your real progress and readiness state.",
    suggestions: coachSuggestions({
      enrolled: true,
      progress,
      readiness,
      submissionStatus: submission?.status ?? null,
      verified: enrollment.verifiedAt !== null,
      repositoryConnected: Boolean(enrollment.repositoryUrl),
    }),
    progress,
    readiness,
  };
}
