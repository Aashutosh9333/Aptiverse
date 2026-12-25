import type { DbLike } from "../activity/service.js";
import { applyProjectDecision } from "../projects/review-adapter.js";
import type { ReviewDomain } from "./rubrics.js";

// B03 domain adapters: everything domain-specific about a review subject —
// display context, evidence identity, contributor link, and completion
// side-effects — behind one interface. The engine (service.ts) never
// branches on domain except through this registry. A future domain
// (exercise, architecture, …) registers an adapter + subject FK + rubric;
// it does not fork the queue/assignment/decision logic.
//
// Relational integrity: the subject is the Submission row itself, whose
// exactly-one-of taskId/projectEnrollmentId is DB-checked (B02). There is no
// unvalidated polymorphic (entityType, entityId) pair anywhere in B03.

export interface SubjectRow {
  id: string;
  taskId: string | null;
  projectEnrollmentId: string | null;
  contributorId: string;
  task?: { id: string; title: string; level: number; skills: string[] } | null;
  projectEnrollment?: {
    id: string;
    project: {
      id: string;
      slug: string;
      title: string;
      level: string;
      category: string;
      technologies?: { technology: { name: string } }[];
      skills?: { skill: { name: string } }[];
    };
  } | null;
}

export interface SubjectContext {
  domain: ReviewDomain;
  title: string;
  kind: string;
  level: string;
  tech: string[];
  taskId: string | null;
  projectId: string | null;
  projectSlug: string | null;
  contributorHref: string;
  evidenceId: string;
}

export interface ReviewDomainAdapter {
  domain: ReviewDomain;
  matches(submission: SubjectRow): boolean;
  context(submission: SubjectRow): SubjectContext;
  /** Completion side-effects inside the decision transaction. */
  onDecision(
    tx: DbLike,
    args: {
      submission: SubjectRow;
      decision: "accepted" | "changes-requested" | "rejected";
      revisionCount: number;
    },
  ): Promise<void>;
}

const contributionAdapter: ReviewDomainAdapter = {
  domain: "contribution",
  matches: (s) => s.taskId !== null,
  context: (s) => ({
    domain: "contribution",
    title: s.task?.title ?? s.taskId ?? s.id,
    kind: "Open Source Contribution",
    level:
      s.task?.level === 3
        ? "Advanced"
        : s.task?.level === 2
          ? "Intermediate"
          : "Beginner",
    tech: s.task?.skills ?? [],
    taskId: s.taskId,
    projectId: null,
    projectSlug: null,
    contributorHref: `/submissions/${s.id.toLowerCase()}`,
    evidenceId: `EVD-${s.id.replace(/\D/g, "")}`,
  }),
  // Contribution completion is the submission/evidence state itself; the
  // task claim intentionally remains as the contributor's record.
  onDecision: async () => {},
};

const projectAdapter: ReviewDomainAdapter = {
  domain: "project",
  matches: (s) => s.projectEnrollmentId !== null,
  context: (s) => {
    const project = s.projectEnrollment?.project;
    const tech = [
      ...(project?.technologies?.map((t) => t.technology.name) ?? []),
      ...(project?.skills?.map((x) => x.skill.name) ?? []),
    ];
    return {
      domain: "project",
      title: project?.title ?? s.id,
      kind: "Project",
      level: project
        ? project.level.charAt(0).toUpperCase() + project.level.slice(1)
        : "Beginner",
      tech: [...new Set(tech)],
      taskId: null,
      projectId: project?.id ?? null,
      projectSlug: project?.slug ?? null,
      contributorHref: project
        ? `/projects/${project.slug}`
        : `/submissions/${s.id.toLowerCase()}`,
      evidenceId: `EVD-PRJ-${s.id.replace(/^SUB-PRJ-/, "")}`,
    };
  },
  onDecision: async (tx, args) => {
    if (!args.submission.projectEnrollmentId) return;
    await applyProjectDecision(tx, {
      enrollmentId: args.submission.projectEnrollmentId,
      contributorId: args.submission.contributorId,
      decision: args.decision,
      submissionId: args.submission.id,
      revisionCount: args.revisionCount,
    });
  },
};

export const REVIEW_ADAPTERS: ReviewDomainAdapter[] = [
  contributionAdapter,
  projectAdapter,
];

export function adapterFor(submission: SubjectRow): ReviewDomainAdapter {
  const adapter = REVIEW_ADAPTERS.find((a) => a.matches(submission));
  if (!adapter) {
    throw new Error(
      `Submission ${submission.id} has no review domain adapter (exactly-one subject violated).`,
    );
  }
  return adapter;
}

/** Prisma include that loads everything adapters/context need (no N+1). */
export const subjectInclude = {
  task: { select: { id: true, title: true, level: true, skills: true } },
  projectEnrollment: {
    select: {
      id: true,
      project: {
        select: {
          id: true,
          slug: true,
          title: true,
          level: true,
          category: true,
          technologies: {
            orderBy: { position: "asc" as const },
            select: { technology: { select: { name: true } } },
          },
          skills: {
            where: { kind: "required" },
            orderBy: { position: "asc" as const },
            select: { skill: { select: { name: true } } },
          },
        },
      },
    },
  },
} as const;
