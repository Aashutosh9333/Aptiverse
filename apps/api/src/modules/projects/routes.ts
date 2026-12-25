import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { searchRateLimit, sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "../../shared/errors.js";
import { submissionState, submitProjectRevision } from "./review-adapter.js";
import {
  CATALOGUE_TABS,
  ENROLLMENT_STATUSES,
  PROJECT_LEVELS,
  PROJECT_MODES,
  TASK_PROGRESS_STATUSES,
  WORKSPACE_ITEM_KINDS,
  WORKSPACE_ITEM_STATUSES,
  coach,
  createPersonalProject,
  createWorkspaceItem,
  deleteWorkspaceItem,
  enroll,
  listProjects,
  listWorkspaceItems,
  myProjects,
  patchEnrollment,
  patchWorkspaceItem,
  projectActivity,
  projectCategories,
  projectDetail,
  recommendations,
  repositoryView,
  savedProjects,
  saveProject,
  setTaskProgress,
  unsaveProject,
  workspace,
} from "./service.js";

// B02 Project Management & Workspace API (P15/P16). Catalogue reads are
// guest-first (published public projects only); personal tabs, enrollment,
// workspace and submission require a session and are owner-scoped.

export const router = Router();

function parse<T>(schema: z.ZodType<T>, data: unknown, code: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError(code, "Invalid project parameters.", {
      issues: result.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    });
  }
  return result.data;
}

const pageSchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});

const catalogueQuerySchema = pageSchema.extend({
  q: z.string().max(100).optional().default(""),
  tab: z.enum(CATALOGUE_TABS).optional().default("all"),
  category: z.string().max(60).optional(),
  level: z.enum(PROJECT_LEVELS).optional(),
  mode: z.enum(PROJECT_MODES).optional(),
  tech: z.string().max(60).optional(),
  skill: z.string().max(80).optional(),
  featured: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  sort: z.enum(["recommended", "title", "newest", "hours"]).optional().default("recommended"),
});

const PERSONAL_TABS = new Set(["mine", "saved", "completed"]);

router.get("/api/v1/projects", optionalAuth, searchRateLimit, asyncHandler(async (req, res) => {
  const params = parse(catalogueQuerySchema, req.query, "INVALID_PROJECT_QUERY");
  if (PERSONAL_TABS.has(params.tab) && !req.user) {
    throw new UnauthorizedError("UNAUTHORIZED", "Sign in to view your projects.");
  }
  res.json(await listProjects(params, req.user?.id ?? null));
}));

router.get("/api/v1/projects/categories", optionalAuth, searchRateLimit, asyncHandler(async (_req, res) => {
  res.json(await projectCategories());
}));

router.get("/api/v1/projects/recommendations", optionalAuth, searchRateLimit, asyncHandler(async (req, res) => {
  const { limit } = parse(
    z.object({ limit: z.coerce.number().int().min(1).max(20).optional().default(6) }),
    req.query,
    "INVALID_PROJECT_QUERY",
  );
  res.json(await recommendations(req.user?.id ?? null, limit));
}));

const personalSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(2000).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  level: z.enum(PROJECT_LEVELS).optional(),
  mode: z.enum(PROJECT_MODES).optional(),
  technologies: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
});

router.post("/api/v1/projects/personal", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(personalSchema, req.body, "INVALID_PROJECT");
  const result = await createPersonalProject(req.user!.id, body);
  res.status(201).json({ item: result.project, enrollmentId: result.enrollmentId });
}));

router.get("/api/v1/projects/:id", optionalAuth, asyncHandler(async (req, res) => {
  res.json({ item: await projectDetail(String(req.params.id), req.user?.id ?? null) });
}));

router.get("/api/v1/projects/:id/workspace", optionalAuth, asyncHandler(async (req, res) => {
  res.json({ item: await workspace(String(req.params.id), req.user?.id ?? null) });
}));

router.get("/api/v1/projects/:id/milestones", optionalAuth, asyncHandler(async (req, res) => {
  const detail = await projectDetail(String(req.params.id), req.user?.id ?? null);
  res.json({ items: detail.milestones, projectId: detail.id, slug: detail.slug });
}));

router.get("/api/v1/projects/:id/resources", optionalAuth, asyncHandler(async (req, res) => {
  const detail = await projectDetail(String(req.params.id), req.user?.id ?? null);
  res.json({ items: detail.resources, projectId: detail.id, slug: detail.slug });
}));

router.post("/api/v1/projects/:id/save", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  res.status(201).json(await saveProject(req.user!.id, String(req.params.id)));
}));

router.delete("/api/v1/projects/:id/save", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  res.json(await unsaveProject(req.user!.id, String(req.params.id)));
}));

router.post("/api/v1/projects/:id/enroll", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const result = await enroll(req.user!.id, String(req.params.id));
  const detail = await workspace(result.project.id, req.user!.id);
  res.status(result.created ? 201 : 200).json({
    item: detail.enrollment,
    created: result.created,
    reactivated: result.reactivated,
    workspace: detail,
  });
}));

router.get("/api/v1/users/me/saved-projects", requireAuth, asyncHandler(async (req, res) => {
  const { page, limit } = parse(pageSchema, req.query, "INVALID_PROJECT_QUERY");
  res.json(await savedProjects(req.user!.id, page, limit));
}));

router.get("/api/v1/users/me/projects", requireAuth, asyncHandler(async (req, res) => {
  const params = parse(
    pageSchema.extend({ status: z.enum(ENROLLMENT_STATUSES).optional() }),
    req.query,
    "INVALID_PROJECT_QUERY",
  );
  res.json(await myProjects(req.user!.id, params.status, params.page, params.limit));
}));

async function ownWorkspace(userId: string, id: string) {
  const detail = await workspace(id, userId);
  if (!detail.viewer.enrolled) {
    throw new NotFoundError("PROJECT_NOT_FOUND", "Project not found.");
  }
  return detail;
}

router.get("/api/v1/users/me/projects/:id", requireAuth, asyncHandler(async (req, res) => {
  res.json({ item: await ownWorkspace(req.user!.id, String(req.params.id)) });
}));

const enrollmentPatchSchema = z
  .object({
    status: z.enum(["active", "paused", "archived"]).optional(),
    repositoryUrl: z.string().max(2048).nullable().optional(),
    repositoryBranch: z.string().trim().min(1).max(120).nullable().optional(),
    deploymentUrl: z.string().max(2048).nullable().optional(),
    readmeUrl: z.string().max(2048).nullable().optional(),
    summary: z.string().max(2000).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Empty patch." });

router.patch("/api/v1/users/me/projects/:id", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(enrollmentPatchSchema, req.body, "INVALID_ENROLLMENT");
  res.json({ item: await patchEnrollment(req.user!.id, String(req.params.id), body) });
}));

router.get("/api/v1/users/me/projects/:id/workspace", requireAuth, asyncHandler(async (req, res) => {
  res.json({ item: await ownWorkspace(req.user!.id, String(req.params.id)) });
}));

router.get("/api/v1/users/me/projects/:id/progress", requireAuth, asyncHandler(async (req, res) => {
  const detail = await ownWorkspace(req.user!.id, String(req.params.id));
  res.json({ progress: detail.progress, readiness: detail.readiness, milestones: detail.milestones });
}));

router.get("/api/v1/users/me/projects/:id/activity", requireAuth, asyncHandler(async (req, res) => {
  const { limit } = parse(
    z.object({ limit: z.coerce.number().int().min(1).max(100).optional().default(30) }),
    req.query,
    "INVALID_PROJECT_QUERY",
  );
  res.json(await projectActivity(req.user!.id, String(req.params.id), limit));
}));

router.get("/api/v1/users/me/projects/:id/coach", requireAuth, asyncHandler(async (req, res) => {
  res.json(await coach(req.user!.id, String(req.params.id)));
}));

router.patch("/api/v1/users/me/projects/:id/tasks/:taskId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ status: z.enum(TASK_PROGRESS_STATUSES) }), req.body, "INVALID_TASK_PROGRESS");
  res.json(await setTaskProgress(req.user!.id, String(req.params.id), String(req.params.taskId), body.status));
}));

const itemCreateSchema = z.object({
  kind: z.enum(WORKSPACE_ITEM_KINDS),
  title: z.string().trim().min(3).max(240),
  body: z.string().max(5000).nullable().optional(),
  url: z.string().max(2048).nullable().optional(),
  status: z.enum(WORKSPACE_ITEM_STATUSES).optional(),
});

router.get("/api/v1/users/me/projects/:id/items", requireAuth, asyncHandler(async (req, res) => {
  const { kind } = parse(z.object({ kind: z.enum(WORKSPACE_ITEM_KINDS).optional() }), req.query, "INVALID_PROJECT_QUERY");
  res.json(await listWorkspaceItems(req.user!.id, String(req.params.id), kind));
}));

router.post("/api/v1/users/me/projects/:id/items", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(itemCreateSchema, req.body, "INVALID_WORKSPACE_ITEM");
  res.status(201).json({ item: await createWorkspaceItem(req.user!.id, String(req.params.id), body) });
}));

router.patch("/api/v1/users/me/projects/:id/items/:itemId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(itemCreateSchema.omit({ kind: true }).partial(), req.body, "INVALID_WORKSPACE_ITEM");
  res.json({ item: await patchWorkspaceItem(req.user!.id, String(req.params.id), String(req.params.itemId), body) });
}));

router.delete("/api/v1/users/me/projects/:id/items/:itemId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  await deleteWorkspaceItem(req.user!.id, String(req.params.id), String(req.params.itemId));
  res.status(204).send();
}));

router.get("/api/v1/users/me/projects/:id/repository", requireAuth, asyncHandler(async (req, res) => {
  res.json(await repositoryView(req.user!.id, String(req.params.id)));
}));

router.patch("/api/v1/users/me/projects/:id/repository", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(
    z.object({
      repositoryUrl: z.string().max(2048).nullable(),
      repositoryBranch: z.string().trim().min(1).max(120).nullable().optional(),
    }),
    req.body,
    "INVALID_REPOSITORY",
  );
  await patchEnrollment(req.user!.id, String(req.params.id), body);
  res.json(await repositoryView(req.user!.id, String(req.params.id)));
}));

router.delete("/api/v1/users/me/projects/:id/repository", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  await patchEnrollment(req.user!.id, String(req.params.id), { repositoryUrl: null, repositoryBranch: null });
  res.json(await repositoryView(req.user!.id, String(req.params.id)));
}));

router.get("/api/v1/users/me/projects/:id/submission", requireAuth, asyncHandler(async (req, res) => {
  res.json(await submissionState(req.user!.id, String(req.params.id)));
}));

const revisionSchema = z.object({
  repositoryUrl: z.string().max(2048),
  deploymentUrl: z.string().max(2048).nullable().optional(),
  readmeUrl: z.string().max(2048).nullable().optional(),
  summary: z.string().trim().min(10).max(2000),
  artifacts: z.string().max(500).optional(),
  acSelf: z.number().int().min(0).max(10).optional(),
});

router.post("/api/v1/users/me/projects/:id/submission/revisions", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(revisionSchema, req.body, "INVALID_REVISION");
  res.status(201).json(await submitProjectRevision(req.user!.id, String(req.params.id), body));
}));
