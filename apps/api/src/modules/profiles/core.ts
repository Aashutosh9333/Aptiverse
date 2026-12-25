import { db } from "../../lib/db.js";
import { isUniqueViolation } from "../../shared/errors.js";

// B04 profiles core: handle rules, profile/portfolio provisioning,
// visibility precedence, and the ONE 3-level skill-verification derivation
// used by the editor, preview, public DTO, search and docs.
//
// Skill verification (never stored, never user-settable):
//   1 Self-reported     — the user claimed the skill (PortfolioSkill row).
//   2 Learning-backed   — real Aptiverse activity demonstrates practice:
//                         completed lessons/quizzes in a mapped learning
//                         path, a project enrollment using the skill, or a
//                         contribution submission using the skill.
//   3 Verified evidence — accepted + reviewer-evaluated work (B03 decision
//                         ACCEPTED, or legacy accepted submission) whose
//                         evidence record is not revoked.
// Claim (claimedLevel) and demonstrated level are always separate fields.

export const VISIBILITIES = ["public", "unlisted", "private"] as const;
export type Visibility = (typeof VISIBILITIES)[number];
export const ITEM_VISIBILITIES = ["public", "private"] as const;

export const SECTION_DEFS = [
  { key: "profile", title: "Profile & Introduction" },
  { key: "about", title: "About Me" },
  { key: "skills", title: "Technical Skills" },
  { key: "projects", title: "Featured Projects" },
  { key: "evidence", title: "Engineering Evidence" },
  { key: "contributions", title: "Open-Source Contributions" },
  { key: "experience", title: "Work Experience" },
  { key: "education", title: "Education" },
  { key: "certifications", title: "Certifications" },
  { key: "resume", title: "Resume & Links" },
  { key: "contact", title: "Contact" },
] as const;
export type SectionKey = (typeof SECTION_DEFS)[number]["key"];

// Handles that would impersonate the platform, collide with routes, or
// confuse state handling. Checked after normalization.
export const RESERVED_HANDLES = new Set([
  "admin", "administrator", "api", "aptiverse", "auth", "support", "help",
  "settings", "login", "signup", "sign-up", "register", "search", "projects",
  "project", "jobs", "job", "hire", "hiring", "reviews", "review", "evidence",
  "learn", "library", "workspace", "home", "dashboard", "me", "public",
  "private", "unpublished", "not-found", "portfolio", "portfolios", "profile",
  "profiles", "p", "u", "user", "users", "demo", "test", "official", "team",
  "staff", "moderator", "system", "root", "null", "undefined", "about",
  "contact", "terms", "privacy", "blog", "careers", "community", "inbox",
  "notifications", "progress", "tasks", "open-source", "institutions",
  "studio", "practice", "applications", "submissions", "sitemap", "robots",
]);

export function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

export type HandleProblem =
  | "too_short"
  | "too_long"
  | "invalid_characters"
  | "must_start_with_letter"
  | "consecutive_hyphens"
  | "reserved";

/** Returns null when the normalized handle is well-formed and not reserved. */
export function handleProblem(normalized: string): HandleProblem | null {
  if (normalized.length < 3) return "too_short";
  if (normalized.length > 30) return "too_long";
  if (!/^[a-z0-9-]+$/.test(normalized)) return "invalid_characters";
  if (!/^[a-z]/.test(normalized) || normalized.endsWith("-"))
    return "must_start_with_letter";
  if (normalized.includes("--")) return "consecutive_hyphens";
  if (RESERVED_HANDLES.has(normalized)) return "reserved";
  return null;
}

export function suggestHandle(nameOrEmail: string): string {
  const base = nameOrEmail
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 30)
    .replace(/-+$/, "");
  const candidate = /^[a-z]/.test(base) ? base : `dev-${base}`;
  return candidate.length >= 3 ? candidate : `${candidate}-dev`;
}

export function normalizeSkillName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Provision UserProfile + Portfolio + default sections for a user.
 * Idempotent and race-safe: unique constraints are the backstop, a losing
 * concurrent create refetches the winner's rows.
 */
export async function ensureProfileAndPortfolio(
  userId: string,
  displayName = "",
) {
  const existing = await db.userProfile.findUnique({ where: { userId } });
  const existingPortfolio = await db.portfolio.findUnique({
    where: { userId },
  });
  if (existing && existingPortfolio) {
    return { profile: existing, portfolio: existingPortfolio };
  }
  try {
    return await db.$transaction(async (tx) => {
      const profile =
        existing ??
        (await tx.userProfile.create({
          data: { userId, displayName: displayName.slice(0, 100) },
        }));
      const portfolio =
        existingPortfolio ??
        (await tx.portfolio.create({ data: { userId } }));
      const sectionCount = await tx.portfolioSection.count({
        where: { portfolioId: portfolio.id },
      });
      if (sectionCount === 0) {
        await tx.portfolioSection.createMany({
          data: SECTION_DEFS.map((s, i) => ({
            portfolioId: portfolio.id,
            key: s.key,
            title: s.title,
            position: i,
            // Certifications start hidden, matching the P18 design.
            visible: s.key !== "certifications",
          })),
        });
      }
      return { profile, portfolio };
    });
  } catch (err) {
    if (!isUniqueViolation(err)) throw err;
    const profile = await db.userProfile.findUniqueOrThrow({
      where: { userId },
    });
    const portfolio = await db.portfolio.findUniqueOrThrow({
      where: { userId },
    });
    return { profile, portfolio };
  }
}

const VISIBILITY_RANK: Record<Visibility, number> = {
  public: 0,
  unlisted: 1,
  private: 2,
};

/**
 * Effective visibility = most restrictive of profile + portfolio, with
 * moderation restriction and account ban overriding everything.
 * Unlisted means reachable by direct link, excluded from search/sitemap,
 * and noindex — it is NOT private (anyone with the link can view).
 */
export function effectiveVisibility(input: {
  profileVisibility: string;
  portfolioVisibility: string;
  restricted: boolean;
  banned: boolean;
}): Visibility {
  if (input.restricted || input.banned) return "private";
  const a = VISIBILITY_RANK[input.profileVisibility as Visibility] ?? 2;
  const b = VISIBILITY_RANK[input.portfolioVisibility as Visibility] ?? 2;
  const rank = Math.max(a, b);
  return rank === 2 ? "private" : rank === 1 ? "unlisted" : "public";
}

export interface SkillVerification {
  /** 1 self-reported, 2 learning-backed, 3 verified evidence. */
  level: 1 | 2 | 3;
  label: "Self-reported" | "Learning-backed" | "Verified evidence";
  evidenceCount: number;
  evidenceIds: string[];
  learningSignals: string[];
}

export const VERIFICATION_LABELS = {
  1: "Self-reported",
  2: "Learning-backed",
  3: "Verified evidence",
} as const;

// Deterministic learning-path → skill mapping for level 2. A completed
// lesson or correct quiz in one of these paths is learning-backed practice
// of the mapped skills. Unknown paths map by title containment only.
const PATH_SKILLS: Record<string, string[]> = {
  javascript: ["JavaScript"],
  react: ["React", "JavaScript"],
  "full-stack-pern": ["PostgreSQL", "Express", "React", "Node.js"],
  postgresql: ["PostgreSQL", "SQL"],
};

interface DerivationAccumulator {
  evidenceIds: Set<string>;
  learningSignals: Set<string>;
}

/**
 * Derive verification for every skill the user has any signal for.
 * Revoked evidence contributes nothing: revocation drops a skill from
 * level 3 to level 2 (if learning signals remain) or 1 (claim only).
 */
export async function deriveSkillVerification(
  userId: string,
): Promise<Map<string, SkillVerification>> {
  const acc = new Map<string, DerivationAccumulator>();
  const touch = (name: string): DerivationAccumulator => {
    const key = normalizeSkillName(name);
    let entry = acc.get(key);
    if (!entry) {
      entry = { evidenceIds: new Set(), learningSignals: new Set() };
      acc.set(key, entry);
    }
    return entry;
  };

  const [evidence, enrollments, submissions, progress, quizzes] =
    await Promise.all([
      db.skillEvidence.findMany({
        where: { submission: { contributorId: userId }, shareRevoked: false },
        select: {
          id: true,
          submission: {
            select: {
              status: true,
              task: { select: { skills: true } },
              projectEnrollment: {
                select: {
                  project: {
                    select: {
                      skills: {
                        where: { kind: "required" },
                        select: { skill: { select: { name: true } } },
                      },
                    },
                  },
                },
              },
            },
          },
          reviewRequest: {
            select: { decision: { select: { outcome: true } } },
          },
        },
      }),
      db.projectEnrollment.findMany({
        where: { userId, status: { not: "archived" } },
        select: {
          status: true,
          project: {
            select: {
              title: true,
              skills: {
                where: { kind: "required" },
                select: { skill: { select: { name: true } } },
              },
            },
          },
        },
      }),
      db.submission.findMany({
        where: {
          contributorId: userId,
          status: {
            in: ["submitted", "under-review", "changes-requested", "accepted"],
          },
        },
        select: { status: true, task: { select: { skills: true } } },
      }),
      db.topicProgress.findMany({
        where: { userId, status: "completed" },
        select: {
          topic: {
            select: {
              title: true,
              path: { select: { slug: true, title: true } },
            },
          },
        },
      }),
      db.quizAttempt.findMany({
        where: { userId, correct: true },
        select: {
          topic: {
            select: { path: { select: { slug: true, title: true } } },
          },
        },
        distinct: ["topicId"],
      }),
    ]);

  for (const ev of evidence) {
    // Level 3 requires an accepted reviewer decision (B03) or, for pre-B03
    // rows, an accepted submission. Evidence alone is not enough.
    const accepted =
      ev.reviewRequest?.decision?.outcome === "ACCEPTED" ||
      (!ev.reviewRequest && ev.submission.status === "accepted");
    if (!accepted) continue;
    const names = [
      ...(ev.submission.task?.skills ?? []),
      ...(ev.submission.projectEnrollment?.project.skills.map(
        (s) => s.skill.name,
      ) ?? []),
    ];
    for (const name of names) touch(name).evidenceIds.add(ev.id);
  }

  for (const enrollment of enrollments) {
    for (const s of enrollment.project.skills) {
      touch(s.skill.name).learningSignals.add(
        `Project: ${enrollment.project.title}`,
      );
    }
  }
  for (const sub of submissions) {
    for (const name of sub.task?.skills ?? []) {
      touch(name).learningSignals.add("Open-source contribution submission");
    }
  }
  const pathSignal = (slug: string, title: string, kind: string) => {
    for (const name of PATH_SKILLS[slug] ?? []) {
      touch(name).learningSignals.add(`${kind}: ${title}`);
    }
  };
  for (const row of progress) {
    pathSignal(row.topic.path.slug, row.topic.path.title, "Completed lessons");
  }
  for (const row of quizzes) {
    pathSignal(row.topic.path.slug, row.topic.path.title, "Passed quizzes");
  }

  const out = new Map<string, SkillVerification>();
  for (const [key, entry] of acc) {
    const level: 1 | 2 | 3 =
      entry.evidenceIds.size > 0 ? 3 : entry.learningSignals.size > 0 ? 2 : 1;
    out.set(key, {
      level,
      label: VERIFICATION_LABELS[level],
      evidenceCount: entry.evidenceIds.size,
      evidenceIds: [...entry.evidenceIds],
      learningSignals: [...entry.learningSignals].slice(0, 5),
    });
  }
  return out;
}

/** Verification for one claimed skill (level 1 when no other signal). */
export function verificationFor(
  map: Map<string, SkillVerification>,
  skillName: string,
): SkillVerification {
  return (
    map.get(normalizeSkillName(skillName)) ?? {
      level: 1,
      label: VERIFICATION_LABELS[1],
      evidenceCount: 0,
      evidenceIds: [],
      learningSignals: [],
    }
  );
}

/**
 * Honest aggregation for the editor: learning, projects, contributions,
 * reviews and evidence kept in separate buckets. Achievements are milestone
 * markers, never evidence. Nothing user-entered is counted as verified.
 */
export async function profileAggregation(userId: string) {
  const [
    enrollments,
    completedLessons,
    quizzesPassed,
    projectEnrollments,
    submissions,
    evidence,
    achievements,
    verification,
  ] = await Promise.all([
    db.enrollment.count({ where: { userId } }),
    db.topicProgress.count({ where: { userId, status: "completed" } }),
    db.quizAttempt.count({ where: { userId, correct: true } }),
    db.projectEnrollment.groupBy({
      by: ["status"],
      where: { userId },
      _count: { _all: true },
    }),
    db.submission.groupBy({
      by: ["status"],
      where: { contributorId: userId },
      _count: { _all: true },
    }),
    db.skillEvidence.findMany({
      where: { submission: { contributorId: userId } },
      select: {
        shareRevoked: true,
        submission: { select: { status: true } },
        reviewRequest: {
          select: { decision: { select: { outcome: true } } },
        },
      },
    }),
    db.userAchievement.count({ where: { userId } }),
    deriveSkillVerification(userId),
  ]);

  const verifiedEvidence = evidence.filter(
    (ev) =>
      !ev.shareRevoked &&
      (ev.reviewRequest?.decision?.outcome === "ACCEPTED" ||
        (!ev.reviewRequest && ev.submission.status === "accepted")),
  ).length;

  const byStatus = (rows: { status: string; _count: { _all: number } }[]) =>
    Object.fromEntries(rows.map((r) => [r.status, r._count._all]));

  const skillsByLevel = { selfReported: 0, learningBacked: 0, verified: 0 };
  for (const v of verification.values()) {
    if (v.level === 3) skillsByLevel.verified += 1;
    else if (v.level === 2) skillsByLevel.learningBacked += 1;
    else skillsByLevel.selfReported += 1;
  }

  return {
    learning: {
      enrolledPaths: enrollments,
      completedLessons,
      quizzesPassed,
      kind: "learning-backed" as const,
    },
    projects: { byStatus: byStatus(projectEnrollments) },
    contributions: { byStatus: byStatus(submissions) },
    evidence: {
      total: evidence.length,
      verified: verifiedEvidence,
      revoked: evidence.filter((e) => e.shareRevoked).length,
      kind: "verified-evidence" as const,
    },
    achievements: { total: achievements, kind: "milestone-marker" as const },
    skillsByVerificationLevel: skillsByLevel,
  };
}
