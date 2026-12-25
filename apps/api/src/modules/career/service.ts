// B15 career service: cross-module aggregation (B01 learning, B02
// projects, B03 evidence, B04 portfolio, B05 jobs, B13 research, B14
// academic completion) + milestones/activity/notifications reuse.
// No domain data is duplicated: signals are read live from the owning
// modules, so revocation (evidence) and privacy changes apply at once.
import { db } from "../../lib/db.js";
import { notify } from "../admin/shared.js";
import {
  aggregateSkills, classifyGaps, computeReadiness,
  type AggregatedSkill, type GapItem, type RoleRequirement, type SkillSignal,
} from "./core.js";

export async function collectSkillSignals(userId: string): Promise<SkillSignal[]> {
  const signals: SkillSignal[] = [];
  const [portfolio, enrollments, evidence, progress, completions, papers] =
    await Promise.all([
      db.portfolio.findUnique({
        where: { userId },
        include: { skills: true },
      }),
      db.projectEnrollment.findMany({
        where: { userId, status: { in: ["completed", "verified", "active"] } },
        include: { project: { include: { skills: { include: { skill: true } } } } },
      }),
      db.skillEvidence.findMany({
        where: {
          shareRevoked: false,
          submission: { contributorId: userId, status: "accepted" },
        },
        include: {
          submission: {
            include: {
              task: true,
              projectEnrollment: {
                include: { project: { include: { skills: { include: { skill: true } } } } },
              },
            },
          },
        },
      }),
      db.topicProgress.findMany({
        where: { userId, status: "completed" },
        include: { topic: { include: { path: true } } },
      }),
      db.academicCompletionRecord.findMany({
        where: { studentId: userId, status: "ISSUED" },
        include: { cohort: true },
      }),
      db.userPaper.count({ where: { userId, status: "COMPLETED" } }),
    ]);

  for (const s of portfolio?.skills ?? []) {
    signals.push({ skillName: s.name, provenance: "SELF_REPORTED", source: "B04 portfolio claim (level 1)" });
  }
  for (const e of enrollments) {
    const done = e.status === "completed" || e.status === "verified" || e.completedAt;
    for (const ps of e.project.skills.filter((x) => x.kind === "required")) {
      signals.push({
        skillName: ps.skill.name,
        provenance: done ? "PROJECT_BACKED" : "LEARNING_BACKED",
        source: `B02 project "${e.project.title}" (${e.status})`,
      });
    }
  }
  for (const ev of evidence) {
    const skills = ev.submission.projectEnrollment?.project.skills ?? [];
    if (skills.length) {
      for (const ps of skills) {
        signals.push({
          skillName: ps.skill.name, provenance: "VERIFIED_EVIDENCE",
          source: `B03 verified evidence ${ev.id}`,
        });
      }
    } else if (ev.submission.task) {
      for (const name of ev.submission.task.skills) {
        signals.push({
          skillName: name, provenance: "VERIFIED_EVIDENCE",
          source: `B03 verified evidence ${ev.id} (${ev.submission.task.id})`,
        });
      }
    }
  }
  // Learning-backed: completed topics linked to skills via B09 links,
  // falling back to the path title keywords only when links exist.
  const topicIds = progress.map((p) => p.topicId);
  if (topicIds.length) {
    const links = await db.curriculumSkillLink.findMany({
      where: { entityId: { in: topicIds } },
      include: { skill: true },
    });
    for (const l of links) {
      signals.push({
        skillName: l.skill.name, provenance: "LEARNING_BACKED",
        source: "B01/B09 completed lesson linked to skill",
      });
    }
  }
  for (const c of completions) {
    signals.push({
      skillName: "Academic Completion", provenance: "LEARNING_BACKED",
      source: `B14 completion record (${c.cohort.name}) — institution-issued, not B03 evidence`,
    });
  }
  if (papers > 0) {
    signals.push({
      skillName: "Research Reading", provenance: "LEARNING_BACKED",
      source: `B13 ${papers} paper(s) marked completed — reading is not verified competence`,
    });
  }
  return signals;
}

export async function aggregatedSkills(userId: string): Promise<AggregatedSkill[]> {
  return aggregateSkills(await collectSkillSignals(userId));
}

export async function roleRequirements(roleId: string): Promise<{
  role: { id: string; slug: string; title: string } | null;
  versionId: string | null;
  requirements: RoleRequirement[];
}> {
  const role = await db.careerRole.findFirst({
    where: { OR: [{ id: roleId }, { slug: roleId }], status: "published" },
    include: {
      versions: {
        orderBy: { version: "desc" }, take: 1,
        include: { skills: { orderBy: { position: "asc" } } },
      },
    },
  });
  if (!role) return { role: null, versionId: null, requirements: [] };
  const v = role.versions[0];
  return {
    role: { id: role.id, slug: role.slug, title: role.title },
    versionId: v?.id ?? null,
    requirements: (v?.skills ?? []).map((s) => ({
      skillName: s.skillName, category: s.category, level: s.requirementLevel,
      importance: s.importance, weight: s.weight,
    })),
  };
}

export async function gapsForGoal(userId: string, roleId: string): Promise<{
  roleTitle: string; gaps: GapItem[]; aggregated: AggregatedSkill[];
}> {
  const [{ role, requirements }, aggregated] = await Promise.all([
    roleRequirements(roleId), aggregatedSkills(userId),
  ]);
  return { roleTitle: role?.title ?? "", gaps: classifyGaps(requirements, aggregated), aggregated };
}

export async function readinessForGoal(userId: string, goalId: string, roleId: string) {
  const { gaps } = await gapsForGoal(userId, roleId);
  const required = gaps.filter((g) => g.importance === "required");
  const weightOf = (g: GapItem) =>
    g.classification === "SATISFIED" ? 1
    : g.classification === "PARTIALLY_SUPPORTED" ? 0.5
    : g.classification === "INSUFFICIENT_EVIDENCE" ? 0.25 : 0;
  const skillCoverage = required.length
    ? required.reduce((a, g) => a + weightOf(g) * g.weight, 0) /
      required.reduce((a, g) => a + g.weight, 0)
    : null;
  const [topicsTotal, topicsDone, projectsTotal, projectsDone, evidenceCount,
    resumes, interview] = await Promise.all([
    db.topic.count({ where: { editorialStatus: "PUBLISHED" } }),
    db.topicProgress.count({ where: { userId, status: "completed" } }),
    db.projectEnrollment.count({ where: { userId } }),
    db.projectEnrollment.count({
      where: { userId, OR: [{ status: "completed" }, { status: "verified" }] },
    }),
    db.skillEvidence.count({
      where: { shareRevoked: false, submission: { contributorId: userId, status: "accepted" } },
    }),
    db.resume.findMany({ where: { userId, status: "active" }, select: { content: true } }),
    db.interviewPrepProgress.findMany({ where: { userId } }),
  ]);
  const resumeScore = resumes.length === 0 ? 0
    : Math.min(1, 0.5 + (resumes.some((r) => {
        const c = r.content as { summary?: string; skills?: string[] };
        return (c.summary ?? "").length >= 40 && (c.skills ?? []).length >= 3;
      }) ? 0.5 : 0));
  const interviewScore = interview.length === 0 ? null
    : interview.filter((i) => i.status === "completed").length /
      Math.max(1, interview.length);
  const readiness = computeReadiness({
    skillCoverage,
    learningCompletion: topicsTotal ? Math.min(1, topicsDone / Math.min(topicsTotal, 20)) : null,
    projects: projectsTotal ? projectsDone / projectsTotal : 0,
    verifiedEvidence: Math.min(1, evidenceCount / 3),
    resumePreparation: resumeScore,
    // Self-assessed checklist only until B16; null (unavailable) when
    // the user has not started, disclosed in the component explanation.
    interviewPreparation: interviewScore,
  });
  return { readiness, gaps, goalId };
}

export async function recordCareerActivity(
  userId: string, type: string, entityId: string, title: string,
) {
  await db.learningActivity.upsert({
    where: { userId_idempotencyKey: { userId, idempotencyKey: `career:${type}:${entityId}` } },
    update: {},
    create: {
      userId, type: `career.${type}`, entityType: "career", entityId, title,
      idempotencyKey: `career:${type}:${entityId}`,
    },
  }).catch(() => undefined);
}

export const MILESTONE_DEFS: Record<string, { title: string; criteria: string }> = {
  first_goal: { title: "First career goal created", criteria: "Create an active career goal" },
  first_project: { title: "First relevant project completed", criteria: "Complete a B02 project" },
  first_evidence: { title: "First verified skill evidence obtained", criteria: "Earn B03 formally reviewed evidence" },
  resume_completed: { title: "Resume completed", criteria: "Resume with summary and skills saved as a version" },
  portfolio_published: { title: "Portfolio published", criteria: "Publish the B04 portfolio" },
  first_application: { title: "First job application submitted", criteria: "Submit a B05 application" },
  interview_plan: { title: "Interview preparation plan completed", criteria: "Complete all interview checklist categories" },
  roadmap_generated: { title: "Career roadmap generated", criteria: "Generate a preparation roadmap" },
};

export async function awardMilestone(
  userId: string, code: string, goalId?: string | null, sourceRef?: string,
) {
  const def = MILESTONE_DEFS[code];
  if (!def) return null;
  const existing = await db.careerMilestone.findUnique({
    where: { userId_code: { userId, code } },
  });
  if (existing) return existing;
  const row = await db.careerMilestone.create({
    data: { userId, code, title: def.title, criteria: def.criteria, goalId: goalId ?? null, sourceRef: sourceRef ?? null },
  });
  await db.$transaction(async (tx) => {
    await notify(tx, userId, "career_milestone",
      `Career milestone: ${def.title}`, "/career", `career-milestone:${userId}:${code}`);
  }).catch(() => undefined);
  await recordCareerActivity(userId, "milestone", code, def.title);
  return row;
}

/** Evaluate milestones from actual records (idempotent). */
export async function evaluateMilestones(userId: string) {
  const [goals, projectsDone, evidence, portfolio, applications, interview] =
    await Promise.all([
      db.careerGoal.count({ where: { userId } }),
      db.projectEnrollment.count({
        where: { userId, OR: [{ status: "completed" }, { status: "verified" }] },
      }),
      db.skillEvidence.count({
        where: { shareRevoked: false, submission: { contributorId: userId, status: "accepted" } },
      }),
      db.portfolio.findUnique({ where: { userId }, select: { status: true } }),
      db.jobApplication.count({
        where: { candidateId: userId, submittedAt: { not: null } },
      }),
      db.interviewPrepProgress.findMany({ where: { userId } }),
    ]);
  if (goals > 0) await awardMilestone(userId, "first_goal");
  if (projectsDone > 0) await awardMilestone(userId, "first_project");
  if (evidence > 0) await awardMilestone(userId, "first_evidence");
  if (portfolio?.status === "published") await awardMilestone(userId, "portfolio_published");
  if (applications > 0) await awardMilestone(userId, "first_application");
  if (interview.length >= 12 && interview.every((i) => i.status === "completed")) {
    await awardMilestone(userId, "interview_plan");
  }
  return db.careerMilestone.findMany({
    where: { userId }, orderBy: { completedAt: "asc" },
  });
}
