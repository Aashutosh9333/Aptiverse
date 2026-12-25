import express, { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import {
  publicProfileRateLimit,
  sensitiveRateLimit,
} from "../../middleware/rate-limit.js";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
  isUniqueViolation,
} from "../../shared/errors.js";
import {
  deriveSkillVerification,
  effectiveVisibility,
  ensureProfileAndPortfolio,
  normalizeSkillName,
  profileAggregation,
  verificationFor,
  VISIBILITIES,
} from "../profiles/core.js";
import {
  assertVersion,
  cleanMultiline,
  cleanText,
  cleanUrl,
  parseBody,
} from "../profiles/http.js";
import {
  localMediaStorage,
  newStorageKey,
  validateMedia,
  type MediaKind,
} from "./media.js";
import {
  buildSnapshot,
  publicDtoFromSnapshot,
  snapshotSearchText,
  type PortfolioSnapshot,
} from "./snapshot.js";

// B04 portfolio editor API (P18) + media. Every query is owner-scoped;
// cross-user ids are indistinguishable from missing ids (404).

export const router = Router();

const itemVisibility = z.enum(["public", "private"]);

async function ownPortfolio(userId: string, name: string) {
  return ensureProfileAndPortfolio(userId, name);
}

function completeness(input: {
  displayName: string;
  headline: string;
  summary: string;
  handle: string | null;
  skills: number;
  projects: number;
  evidence: number;
  socialLinks: number;
}): number {
  let score = 0;
  if (input.displayName) score += 15;
  if (input.headline) score += 15;
  if (input.summary.length > 50) score += 15;
  if (input.handle) score += 15;
  if (input.skills >= 5) score += 15;
  else if (input.skills > 0) score += 8;
  if (input.projects > 0) score += 15;
  if (input.evidence > 0) score += 5;
  if (input.socialLinks > 0) score += 5;
  return Math.min(100, score);
}

/** Live status for an aptiverse project showcase row. */
function projectStatus(enrollment: {
  status: string;
  verifiedAt: Date | null;
  submission: {
    status: string;
    evidence: { id: string; shareRevoked: boolean } | null;
  } | null;
} | null): { status: string; badge: string; evidenceId: string | null } {
  if (!enrollment)
    return { status: "self-reported", badge: "Self-reported project", evidenceId: null };
  const verified =
    enrollment.status === "completed" &&
    Boolean(enrollment.verifiedAt) &&
    enrollment.submission?.status === "accepted" &&
    Boolean(enrollment.submission.evidence) &&
    !enrollment.submission.evidence?.shareRevoked;
  if (verified)
    return {
      status: "verified",
      badge: "Engineering Review Accepted",
      evidenceId: enrollment.submission?.evidence?.id ?? null,
    };
  if (enrollment.status === "completed")
    return {
      status: "completed-unverified",
      badge: "Completed — not review-verified",
      evidenceId: null,
    };
  return { status: "in-progress", badge: "In progress", evidenceId: null };
}

async function editorAggregate(userId: string, name: string) {
  const { profile, portfolio } = await ownPortfolio(userId, name);
  const [
    sections,
    skills,
    projects,
    contributions,
    evidenceSelections,
    education,
    experience,
    certifications,
    socialLinks,
    verification,
    aggregation,
    analyticsRows,
  ] = await Promise.all([
    db.portfolioSection.findMany({
      where: { portfolioId: portfolio.id },
      orderBy: { position: "asc" },
    }),
    db.portfolioSkill.findMany({
      where: { portfolioId: portfolio.id },
      orderBy: { position: "asc" },
    }),
    db.portfolioProject.findMany({
      where: { portfolioId: portfolio.id },
      orderBy: { position: "asc" },
      include: {
        projectEnrollment: {
          select: {
            id: true,
            status: true,
            verifiedAt: true,
            repositoryUrl: true,
            deploymentUrl: true,
            project: { select: { id: true, slug: true, title: true } },
            submission: {
              select: {
                status: true,
                evidence: { select: { id: true, shareRevoked: true } },
              },
            },
          },
        },
      },
    }),
    db.portfolioContribution.findMany({
      where: { portfolioId: portfolio.id },
      orderBy: { position: "asc" },
      include: {
        submission: {
          select: {
            id: true,
            status: true,
            task: { select: { id: true, title: true, skills: true } },
            evidence: { select: { id: true, shareRevoked: true } },
          },
        },
      },
    }),
    db.portfolioEvidence.findMany({
      where: { portfolioId: portfolio.id },
      orderBy: { position: "asc" },
      include: {
        evidence: {
          select: {
            id: true,
            visibility: true,
            shareRevoked: true,
            criteriaPassed: true,
            criteriaTotal: true,
            createdAt: true,
            submission: {
              select: {
                status: true,
                task: { select: { title: true, skills: true } },
                projectEnrollment: {
                  select: { project: { select: { title: true } } },
                },
              },
            },
            reviewRequest: {
              select: { decision: { select: { outcome: true } } },
            },
          },
        },
      },
    }),
    db.educationRecord.findMany({
      where: { userId },
      orderBy: { position: "asc" },
    }),
    db.experienceRecord.findMany({
      where: { userId },
      orderBy: { position: "asc" },
    }),
    db.certificationRecord.findMany({
      where: { userId },
      orderBy: { position: "asc" },
    }),
    db.socialLink.findMany({ where: { userId }, orderBy: { position: "asc" } }),
    deriveSkillVerification(userId),
    profileAggregation(userId),
    db.portfolioViewDaily.findMany({
      where: {
        portfolioId: portfolio.id,
        day: { gte: new Date(Date.now() - 30 * 86_400_000) },
      },
      orderBy: { day: "asc" },
    }),
  ]);

  const claimedNormalized = new Set(skills.map((s) => s.normalizedName));
  const derivedSkills = [...verification.entries()]
    .filter(([key]) => !claimedNormalized.has(key))
    .map(([key, v]) => ({
      name: key.replace(/\b\w/g, (c) => c.toUpperCase()),
      normalizedName: key,
      verification: v,
    }));

  const snapshot = portfolio.publishedSnapshot as PortfolioSnapshot | null;
  const draftDirty =
    portfolio.status === "published" &&
    Boolean(
      snapshot &&
        (snapshot.draftVersion !== portfolio.version ||
          snapshot.profileVersion !== profile.version),
    );

  return {
    profile: {
      handle: profile.handle,
      displayName: profile.displayName,
      headline: profile.headline,
      summary: profile.summary,
      about: profile.about,
      location: profile.location,
      availability: profile.availability,
      currentFocus: profile.currentFocus,
      preferredStack: profile.preferredStack,
      focusTags: profile.focusTags,
      avatarMediaId: profile.avatarMediaId,
      avatarUrl: profile.avatarMediaId
        ? `/api/v1/media/${profile.avatarMediaId}`
        : null,
      coverMediaId: profile.coverMediaId,
      coverUrl: profile.coverMediaId
        ? `/api/v1/media/${profile.coverMediaId}`
        : null,
      contactEmail: profile.contactEmail,
      showContactEmail: profile.showContactEmail,
      allowContact: profile.allowContact,
      visibility: profile.visibility,
      restricted: profile.restricted,
      version: profile.version,
    },
    portfolio: {
      id: portfolio.id,
      status: portfolio.status,
      visibility: portfolio.visibility,
      effectiveVisibility: effectiveVisibility({
        profileVisibility: profile.visibility,
        portfolioVisibility: portfolio.visibility,
        restricted: profile.restricted,
        banned: false,
      }),
      template: portfolio.template,
      accent: portfolio.accent,
      resumeMediaId: portfolio.resumeMediaId,
      resumeVisibility: portfolio.resumeVisibility,
      version: portfolio.version,
      publishedVersion: portfolio.publishedVersion,
      publishedAt: portfolio.publishedAt?.toISOString() ?? null,
      unpublishedAt: portfolio.unpublishedAt?.toISOString() ?? null,
      draftDirty,
      publicUrl: profile.handle ? `/p/${profile.handle}` : null,
    },
    sections: sections.map((s) => ({
      id: s.id,
      key: s.key,
      title: s.title,
      visible: s.visible,
      position: s.position,
    })),
    skills: skills.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      claimedLevel: s.claimedLevel,
      visibility: s.visibility,
      position: s.position,
      verification: verificationFor(verification, s.name),
    })),
    derivedSkills,
    projects: projects.map((p) => ({
      id: p.id,
      kind: p.kind,
      projectEnrollmentId: p.projectEnrollmentId,
      title: p.title,
      summary: p.summary,
      role: p.role,
      tech: p.tech,
      repositoryUrl: p.repositoryUrl ?? p.projectEnrollment?.repositoryUrl ?? null,
      demoUrl: p.demoUrl ?? p.projectEnrollment?.deploymentUrl ?? null,
      featured: p.featured,
      visibility: p.visibility,
      position: p.position,
      ...projectStatus(p.projectEnrollment),
      verification:
        p.kind === "external"
          ? { level: 1, label: "Self-reported" }
          : projectStatus(p.projectEnrollment).status === "verified"
            ? { level: 3, label: "Verified evidence" }
            : { level: 2, label: "Learning-backed" },
    })),
    contributions: contributions.map((c) => {
      const sub = c.submission;
      const verified =
        sub?.status === "accepted" &&
        Boolean(sub.evidence) &&
        !sub.evidence?.shareRevoked;
      return {
        id: c.id,
        kind: c.kind,
        submissionId: c.submissionId,
        title: sub?.task?.title ?? c.title,
        repoLabel: c.repoLabel,
        url: c.url,
        statusLabel: verified
          ? "Accepted"
          : c.kind === "external"
            ? c.statusLabel || "Self-reported"
            : "In progress",
        status:
          c.kind === "external"
            ? "self-reported"
            : verified
              ? "verified"
              : "in-progress",
        evidenceId: verified ? (sub?.evidence?.id ?? null) : null,
        visibility: c.visibility,
        position: c.position,
        verification:
          c.kind === "external"
            ? { level: 1, label: "Self-reported" }
            : verified
              ? { level: 3, label: "Verified evidence" }
              : { level: 2, label: "Learning-backed" },
      };
    }),
    evidence: evidenceSelections.map((sel) => {
      const ev = sel.evidence;
      const accepted =
        ev.reviewRequest?.decision?.outcome === "ACCEPTED" ||
        (!ev.reviewRequest && ev.submission.status === "accepted");
      return {
        id: sel.id,
        evidenceId: ev.id,
        title:
          ev.submission.task?.title ??
          ev.submission.projectEnrollment?.project.title ??
          "Reviewed work",
        skills: ev.submission.task?.skills ?? [],
        criteriaPassed: ev.criteriaPassed,
        criteriaTotal: ev.criteriaTotal,
        evidenceVisibility: ev.visibility,
        revoked: ev.shareRevoked,
        accepted,
        publiclyEligible:
          accepted && !ev.shareRevoked && ev.visibility !== "Private",
        visibility: sel.visibility,
        position: sel.position,
        issuedAt: ev.createdAt.toISOString(),
      };
    }),
    education,
    experience,
    certifications,
    socialLinks,
    aggregation,
    analytics: {
      last30Days: {
        views: analyticsRows.reduce((a, r) => a + r.views, 0),
        uniqueVisitorsEstimate: analyticsRows.reduce(
          (a, r) => a + r.uniqueVisitors,
          0,
        ),
        projectClicks: analyticsRows.reduce((a, r) => a + r.projectClicks, 0),
        evidenceClicks: analyticsRows.reduce(
          (a, r) => a + r.evidenceClicks,
          0,
        ),
        contactClicks: analyticsRows.reduce((a, r) => a + r.contactClicks, 0),
        shareClicks: analyticsRows.reduce((a, r) => a + r.shareClicks, 0),
        resumeClicks: analyticsRows.reduce((a, r) => a + r.resumeClicks, 0),
      },
    },
    completeness: completeness({
      displayName: profile.displayName,
      headline: profile.headline,
      summary: profile.summary,
      handle: profile.handle,
      skills: skills.length,
      projects: projects.length,
      evidence: evidenceSelections.length,
      socialLinks: socialLinks.length,
    }),
  };
}

router.get(
  "/api/v1/me/portfolio",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ item: await editorAggregate(req.user!.id, req.user!.name) });
  }),
);

router.patch(
  "/api/v1/me/portfolio",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({
        visibility: z.enum(VISIBILITIES).optional(),
        template: z.enum(["Professional", "Minimal", "Technical"]).optional(),
        accent: z.enum(["Indigo", "Purple", "Cyan"]).optional(),
        resumeVisibility: itemVisibility.optional(),
        version: z.number().int().min(1).optional(),
      }),
      req.body,
    );
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    assertVersion(portfolio.version, body.version);
    await db.$transaction(async (tx) => {
      await tx.portfolio.update({
        where: { id: portfolio.id },
        data: {
          ...(body.visibility ? { visibility: body.visibility } : {}),
          ...(body.template ? { template: body.template } : {}),
          ...(body.accent ? { accent: body.accent } : {}),
          ...(body.resumeVisibility
            ? { resumeVisibility: body.resumeVisibility }
            : {}),
          version: { increment: 1 },
        },
      });
      // One user-facing visibility control drives both rows; precedence in
      // effectiveVisibility still protects against any divergence.
      if (body.visibility) {
        await tx.userProfile.update({
          where: { userId: req.user!.id },
          data: {
            visibility: body.visibility,
            version: { increment: 1 },
          },
        });
      }
    });
    res.json({ item: await editorAggregate(req.user!.id, req.user!.name) });
  }),
);

router.get(
  "/api/v1/me/portfolio/preview",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { profile, portfolio } = await ownPortfolio(
      req.user!.id,
      req.user!.name,
    );
    const snapshot = await buildSnapshot(req.user!.id);
    const dto = await publicDtoFromSnapshot(req.user!.id, snapshot, {
      publishedAt: portfolio.publishedAt?.toISOString() ?? null,
      visibility: effectiveVisibility({
        profileVisibility: profile.visibility,
        portfolioVisibility: portfolio.visibility,
        restricted: profile.restricted,
        banned: false,
      }),
    });
    res.json({ item: { ...dto, isPreview: true } });
  }),
);

router.patch(
  "/api/v1/me/portfolio/sections",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({
        sections: z
          .array(
            z.object({
              key: z.string().min(1).max(40),
              visible: z.boolean(),
              position: z.number().int().min(0).max(50),
            }),
          )
          .min(1)
          .max(20),
        version: z.number().int().min(1).optional(),
      }),
      req.body,
    );
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    assertVersion(portfolio.version, body.version);
    const existing = await db.portfolioSection.findMany({
      where: { portfolioId: portfolio.id },
      select: { id: true, key: true },
    });
    const byKey = new Map(existing.map((s) => [s.key, s.id]));
    const keys = body.sections.map((s) => s.key);
    if (
      new Set(keys).size !== keys.length ||
      keys.some((k) => !byKey.has(k)) ||
      new Set(body.sections.map((s) => s.position)).size !==
        body.sections.length
    ) {
      throw new ValidationError(
        "INVALID_SECTIONS",
        "Sections must be known, unique keys with unique positions.",
      );
    }
    await db.$transaction(async (tx) => {
      // Two-phase position update avoids the unique(portfolio, position)
      // constraint during reorder.
      for (const s of body.sections) {
        await tx.portfolioSection.update({
          where: { id: byKey.get(s.key) },
          data: { position: 1000 + s.position, visible: s.visible },
        });
      }
      for (const s of body.sections) {
        await tx.portfolioSection.update({
          where: { id: byKey.get(s.key) },
          data: { position: s.position },
        });
      }
      await tx.portfolio.update({
        where: { id: portfolio.id },
        data: { version: { increment: 1 } },
      });
    });
    res.json({ item: await editorAggregate(req.user!.id, req.user!.name) });
  }),
);

// ---------- Publish lifecycle ----------

router.post(
  "/api/v1/me/portfolio/publish",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({
        version: z.number().int().min(1).optional(),
        visibility: z.enum(VISIBILITIES).optional(),
      }),
      req.body ?? {},
    );
    const { profile, portfolio } = await ownPortfolio(
      req.user!.id,
      req.user!.name,
    );
    assertVersion(portfolio.version, body.version);
    if (profile.restricted) {
      throw new ValidationError(
        "PROFILE_RESTRICTED",
        "This profile is restricted and cannot be published.",
      );
    }
    if (!profile.handle) {
      throw new ValidationError(
        "HANDLE_REQUIRED",
        "Choose a portfolio handle before publishing.",
      );
    }
    if (!profile.displayName.trim() || !profile.headline.trim()) {
      throw new ValidationError(
        "PROFILE_INCOMPLETE",
        "Display name and headline are required before publishing.",
      );
    }
    const snapshot = await buildSnapshot(req.user!.id);
    const nextVersion = portfolio.publishedVersion + 1;
    const visibility = body.visibility ?? portfolio.visibility;
    await db.$transaction(async (tx) => {
      // Atomic publish: snapshot + denormalized search fields + history +
      // status flip commit together or not at all.
      await tx.portfolio.update({
        where: { id: portfolio.id },
        data: {
          status: "published",
          visibility,
          publishedVersion: nextVersion,
          publishedAt: new Date(),
          unpublishedAt: null,
          publishedSnapshot: snapshot as never,
          publishedDisplayName: snapshot.profile.displayName,
          publishedHeadline: snapshot.profile.headline,
          publishedSearchText:
            visibility === "public" ? snapshotSearchText(snapshot) : null,
          version: { increment: 1 },
        },
      });
      if (body.visibility) {
        await tx.userProfile.update({
          where: { userId: req.user!.id },
          data: { visibility: body.visibility, version: { increment: 1 } },
        });
      }
      await tx.portfolioPublication.create({
        data: {
          portfolioId: portfolio.id,
          version: nextVersion,
          action: "publish",
          snapshot: snapshot as never,
        },
      });
    });
    res.json({ item: await editorAggregate(req.user!.id, req.user!.name) });
  }),
);

router.post(
  "/api/v1/me/portfolio/unpublish",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({ version: z.number().int().min(1).optional() }),
      req.body ?? {},
    );
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    assertVersion(portfolio.version, body.version);
    if (portfolio.status !== "published") {
      throw new ConflictError(
        "NOT_PUBLISHED",
        "Portfolio is not currently published.",
      );
    }
    await db.$transaction(async (tx) => {
      await tx.portfolio.update({
        where: { id: portfolio.id },
        data: {
          status: "unpublished",
          unpublishedAt: new Date(),
          // Search/sitemap/SEO fields cleared immediately; the snapshot is
          // retained only as publication history, never served publicly.
          publishedSearchText: null,
          publishedDisplayName: null,
          publishedHeadline: null,
          version: { increment: 1 },
        },
      });
      await tx.portfolioPublication.create({
        data: {
          portfolioId: portfolio.id,
          version: portfolio.publishedVersion,
          action: "unpublish",
        },
      });
    });
    res.json({ item: await editorAggregate(req.user!.id, req.user!.name) });
  }),
);

router.get(
  "/api/v1/me/portfolio/publications",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const items = await db.portfolioPublication.findMany({
      where: { portfolioId: portfolio.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, version: true, action: true, createdAt: true },
    });
    res.json({ items });
  }),
);

router.get(
  "/api/v1/me/portfolio/analytics",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { days } = parseBody(
      z.object({
        days: z.coerce.number().int().min(1).max(365).optional().default(30),
      }),
      req.query,
    );
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const since = new Date(Date.now() - (days - 1) * 86_400_000);
    const rows = await db.portfolioViewDaily.findMany({
      where: { portfolioId: portfolio.id, day: { gte: since } },
      orderBy: { day: "asc" },
    });
    const byDay = new Map(
      rows.map((r) => [r.day.toISOString().slice(0, 10), r]),
    );
    const daily = Array.from({ length: days }, (_, i) => {
      const date = new Date(since.getTime() + i * 86_400_000)
        .toISOString()
        .slice(0, 10);
      const r = byDay.get(date);
      return {
        date,
        views: r?.views ?? 0,
        uniqueVisitorsEstimate: r?.uniqueVisitors ?? 0,
        projectClicks: r?.projectClicks ?? 0,
        evidenceClicks: r?.evidenceClicks ?? 0,
        contactClicks: r?.contactClicks ?? 0,
        shareClicks: r?.shareClicks ?? 0,
        resumeClicks: r?.resumeClicks ?? 0,
      };
    });
    const sum = (key: keyof (typeof daily)[number]) =>
      daily.reduce((a, d) => a + (d[key] as number), 0);
    res.json({
      item: {
        days,
        daily,
        totals: {
          views: sum("views"),
          uniqueVisitorsEstimate: sum("uniqueVisitorsEstimate"),
          projectClicks: sum("projectClicks"),
          evidenceClicks: sum("evidenceClicks"),
          contactClicks: sum("contactClicks"),
          shareClicks: sum("shareClicks"),
          resumeClicks: sum("resumeClicks"),
        },
        note: "Views are actual recorded page views (bots and owner excluded). Unique visitors is a daily-deduped estimate, not an exact person count.",
      },
    });
  }),
);

router.get(
  "/api/v1/me/portfolio/contact-messages",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const items = await db.portfolioContactMessage.findMany({
      where: { portfolioId: portfolio.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    res.json({ items });
  }),
);

// ---------- Skills (claims; verification always derived) ----------

const skillBody = z.object({
  name: z.string().trim().min(1).max(60),
  category: z.string().trim().min(1).max(60).optional(),
  claimedLevel: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  visibility: itemVisibility.optional(),
});

router.get(
  "/api/v1/me/portfolio/skills",
  requireAuth,
  asyncHandler(async (req, res) => {
    const item = await editorAggregate(req.user!.id, req.user!.name);
    res.json({ items: item.skills, derivedSkills: item.derivedSkills });
  }),
);

router.get(
  "/api/v1/me/portfolio/skills/available",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const [claimed, verification, catalogue] = await Promise.all([
      db.portfolioSkill.findMany({
        where: { portfolioId: portfolio.id },
        select: { normalizedName: true },
      }),
      deriveSkillVerification(req.user!.id),
      db.skill.findMany({
        orderBy: { name: "asc" },
        take: 200,
        select: { id: true, name: true, category: true },
      }),
    ]);
    const claimedSet = new Set(claimed.map((c) => c.normalizedName));
    res.json({
      items: catalogue
        .filter((s) => !claimedSet.has(normalizeSkillName(s.name)))
        .map((s) => ({
          ...s,
          verification: verificationFor(verification, s.name),
        })),
      derivedSkills: [...verification.entries()]
        .filter(([key]) => !claimedSet.has(key))
        .map(([key, v]) => ({ name: key, verification: v })),
    });
  }),
);

router.post(
  "/api/v1/me/portfolio/skills",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(skillBody, req.body);
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const name = cleanText(body.name);
    const normalizedName = normalizeSkillName(name);
    const catalogueSkill = await db.skill.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true, name: true, category: true },
    });
    const count = await db.portfolioSkill.count({
      where: { portfolioId: portfolio.id },
    });
    try {
      const created = await db.portfolioSkill.create({
        data: {
          portfolioId: portfolio.id,
          skillId: catalogueSkill?.id ?? null,
          name: catalogueSkill?.name ?? name,
          normalizedName,
          category: body.category ?? catalogueSkill?.category ?? "General",
          claimedLevel: body.claimedLevel ?? "intermediate",
          visibility: body.visibility ?? "public",
          position: count,
        },
      });
      await db.portfolio.update({
        where: { id: portfolio.id },
        data: { version: { increment: 1 } },
      });
      const verification = await deriveSkillVerification(req.user!.id);
      res.status(201).json({
        item: {
          ...created,
          verification: verificationFor(verification, created.name),
        },
      });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError(
          "SKILL_ALREADY_CLAIMED",
          "That skill is already on your portfolio.",
        );
      }
      throw err;
    }
  }),
);

router.patch(
  "/api/v1/me/portfolio/skills/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({
        category: z.string().trim().min(1).max(60).optional(),
        claimedLevel: z
          .enum(["beginner", "intermediate", "advanced"])
          .optional(),
        visibility: itemVisibility.optional(),
        // Deliberately no verification/badge field: it is derived.
      }),
      req.body,
    );
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const updated = await db.portfolioSkill.updateMany({
      where: { id: String(req.params.id), portfolioId: portfolio.id },
      data: body,
    });
    if (!updated.count)
      throw new NotFoundError("SKILL_NOT_FOUND", "Skill not found.");
    await db.portfolio.update({
      where: { id: portfolio.id },
      data: { version: { increment: 1 } },
    });
    const item = await editorAggregate(req.user!.id, req.user!.name);
    res.json({
      item: item.skills.find((s) => s.id === String(req.params.id)),
    });
  }),
);

router.delete(
  "/api/v1/me/portfolio/skills/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const deleted = await db.portfolioSkill.deleteMany({
      where: { id: String(req.params.id), portfolioId: portfolio.id },
    });
    if (!deleted.count)
      throw new NotFoundError("SKILL_NOT_FOUND", "Skill not found.");
    await db.portfolio.update({
      where: { id: portfolio.id },
      data: { version: { increment: 1 } },
    });
    res.status(204).send();
  }),
);

// Generic reorder for portfolio item collections. The id set must match the
// owner's current collection exactly — foreign or missing ids are rejected.
async function reorderItems(
  collection: "skills" | "projects" | "contributions" | "evidence",
  portfolioId: string,
  ids: string[],
): Promise<void> {
  const model = {
    skills: db.portfolioSkill,
    projects: db.portfolioProject,
    contributions: db.portfolioContribution,
    evidence: db.portfolioEvidence,
  }[collection] as typeof db.portfolioSkill;
  const existing = await model.findMany({
    where: { portfolioId },
    select: { id: true },
  });
  const existingIds = new Set(existing.map((r) => r.id));
  if (
    ids.length !== existingIds.size ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !existingIds.has(id))
  ) {
    throw new ValidationError(
      "INVALID_ORDER",
      "Order must list each of your items exactly once.",
    );
  }
  await db.$transaction(async (tx) => {
    const txModel = {
      skills: tx.portfolioSkill,
      projects: tx.portfolioProject,
      contributions: tx.portfolioContribution,
      evidence: tx.portfolioEvidence,
    }[collection] as typeof tx.portfolioSkill;
    for (const [i, id] of ids.entries()) {
      await txModel.update({ where: { id }, data: { position: i } });
    }
    await tx.portfolio.update({
      where: { id: portfolioId },
      data: { version: { increment: 1 } },
    });
  });
}

const orderBody = z.object({
  ids: z.array(z.string().min(1).max(64)).max(200),
});

for (const collection of [
  "skills",
  "projects",
  "contributions",
  "evidence",
] as const) {
  router.put(
    `/api/v1/me/portfolio/${collection}/order`,
    requireAuth,
    sensitiveRateLimit,
    asyncHandler(async (req, res) => {
      const body = parseBody(orderBody, req.body);
      const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
      await reorderItems(collection, portfolio.id, body.ids);
      res.json({ item: await editorAggregate(req.user!.id, req.user!.name) });
    }),
  );
}

// ---------- Projects showcase ----------

const projectBody = z.object({
  kind: z.enum(["aptiverse", "external"]),
  projectEnrollmentId: z.string().min(1).max(64).optional(),
  title: z.string().trim().min(1).max(160).optional(),
  summary: z.string().max(1000).optional(),
  role: z.string().max(120).optional(),
  tech: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  repositoryUrl: z.string().max(2048).nullable().optional(),
  demoUrl: z.string().max(2048).nullable().optional(),
  featured: z.boolean().optional(),
  visibility: itemVisibility.optional(),
  startedAt: z.string().datetime().nullable().optional(),
  endedAt: z.string().datetime().nullable().optional(),
});

router.get(
  "/api/v1/me/portfolio/projects",
  requireAuth,
  asyncHandler(async (req, res) => {
    const item = await editorAggregate(req.user!.id, req.user!.name);
    res.json({ items: item.projects });
  }),
);

router.get(
  "/api/v1/me/portfolio/projects/available",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const [enrollments, selected] = await Promise.all([
      db.projectEnrollment.findMany({
        where: { userId: req.user!.id },
        orderBy: { lastActivityAt: "desc" },
        select: {
          id: true,
          status: true,
          verifiedAt: true,
          repositoryUrl: true,
          deploymentUrl: true,
          project: {
            select: {
              id: true,
              slug: true,
              title: true,
              summary: true,
              technologies: {
                orderBy: { position: "asc" },
                select: { technology: { select: { name: true } } },
              },
            },
          },
          submission: {
            select: {
              status: true,
              evidence: { select: { id: true, shareRevoked: true } },
            },
          },
        },
      }),
      db.portfolioProject.findMany({
        where: { portfolioId: portfolio.id },
        select: { projectEnrollmentId: true },
      }),
    ]);
    const selectedIds = new Set(
      selected.map((s) => s.projectEnrollmentId).filter(Boolean),
    );
    res.json({
      items: enrollments
        .filter((e) => !selectedIds.has(e.id))
        .map((e) => ({
          projectEnrollmentId: e.id,
          projectId: e.project.id,
          slug: e.project.slug,
          title: e.project.title,
          summary: e.project.summary,
          tech: e.project.technologies.map((t) => t.technology.name),
          enrollmentStatus: e.status,
          ...projectStatus(e),
        })),
    });
  }),
);

router.post(
  "/api/v1/me/portfolio/projects",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(projectBody, req.body);
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    let title = body.title ? cleanText(body.title) : "";
    let tech = body.tech ?? [];
    let summary = body.summary ? cleanMultiline(body.summary) : "";
    if (body.kind === "aptiverse") {
      if (!body.projectEnrollmentId) {
        throw new ValidationError(
          "ENROLLMENT_REQUIRED",
          "projectEnrollmentId is required for Aptiverse projects.",
        );
      }
      const enrollment = await db.projectEnrollment.findFirst({
        where: { id: body.projectEnrollmentId, userId: req.user!.id },
        select: {
          project: {
            select: {
              title: true,
              summary: true,
              technologies: {
                orderBy: { position: "asc" },
                select: { technology: { select: { name: true } } },
              },
            },
          },
        },
      });
      if (!enrollment) {
        throw new NotFoundError(
          "PROJECT_NOT_FOUND",
          "Project enrollment not found.",
        );
      }
      title = title || enrollment.project.title;
      summary = summary || enrollment.project.summary;
      tech = tech.length
        ? tech
        : enrollment.project.technologies.map((t) => t.technology.name);
    } else if (!title) {
      throw new ValidationError(
        "TITLE_REQUIRED",
        "External projects need a title.",
      );
    }
    const startedAt = body.startedAt ? new Date(body.startedAt) : null;
    const endedAt = body.endedAt ? new Date(body.endedAt) : null;
    if (startedAt && endedAt && endedAt < startedAt) {
      throw new ValidationError(
        "INVALID_DATES",
        "End date cannot be before start date.",
      );
    }
    const count = await db.portfolioProject.count({
      where: { portfolioId: portfolio.id },
    });
    try {
      const created = await db.portfolioProject.create({
        data: {
          portfolioId: portfolio.id,
          kind: body.kind,
          projectEnrollmentId:
            body.kind === "aptiverse" ? body.projectEnrollmentId : null,
          title,
          summary,
          role: body.role ? cleanText(body.role) : "",
          tech: [...new Set(tech.map(cleanText))].filter(Boolean),
          repositoryUrl: cleanUrl(body.repositoryUrl, "repositoryUrl"),
          demoUrl: cleanUrl(body.demoUrl, "demoUrl"),
          featured: body.featured ?? false,
          visibility: body.visibility ?? "public",
          position: count,
          startedAt,
          endedAt,
        },
      });
      await db.portfolio.update({
        where: { id: portfolio.id },
        data: { version: { increment: 1 } },
      });
      res.status(201).json({ item: created });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError(
          "PROJECT_ALREADY_ADDED",
          "That project is already on your portfolio.",
        );
      }
      throw err;
    }
  }),
);

router.patch(
  "/api/v1/me/portfolio/projects/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(projectBody.partial().omit({ kind: true, projectEnrollmentId: true }), req.body);
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const data: Record<string, unknown> = {};
    if (body.title !== undefined) data.title = cleanText(body.title);
    if (body.summary !== undefined) data.summary = cleanMultiline(body.summary);
    if (body.role !== undefined) data.role = cleanText(body.role);
    if (body.tech !== undefined)
      data.tech = [...new Set(body.tech.map(cleanText))].filter(Boolean);
    if (body.repositoryUrl !== undefined)
      data.repositoryUrl = cleanUrl(body.repositoryUrl, "repositoryUrl");
    if (body.demoUrl !== undefined)
      data.demoUrl = cleanUrl(body.demoUrl, "demoUrl");
    if (body.featured !== undefined) data.featured = body.featured;
    if (body.visibility !== undefined) data.visibility = body.visibility;
    if (body.startedAt !== undefined)
      data.startedAt = body.startedAt ? new Date(body.startedAt) : null;
    if (body.endedAt !== undefined)
      data.endedAt = body.endedAt ? new Date(body.endedAt) : null;
    const updated = await db.portfolioProject.updateMany({
      where: { id: String(req.params.id), portfolioId: portfolio.id },
      data,
    });
    if (!updated.count)
      throw new NotFoundError("PROJECT_NOT_FOUND", "Project not found.");
    await db.portfolio.update({
      where: { id: portfolio.id },
      data: { version: { increment: 1 } },
    });
    const item = await editorAggregate(req.user!.id, req.user!.name);
    res.json({
      item: item.projects.find((p) => p.id === String(req.params.id)),
    });
  }),
);

router.delete(
  "/api/v1/me/portfolio/projects/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    // Removes only the showcase entry; the enrollment is untouched.
    const deleted = await db.portfolioProject.deleteMany({
      where: { id: String(req.params.id), portfolioId: portfolio.id },
    });
    if (!deleted.count)
      throw new NotFoundError("PROJECT_NOT_FOUND", "Project not found.");
    await db.portfolio.update({
      where: { id: portfolio.id },
      data: { version: { increment: 1 } },
    });
    res.status(204).send();
  }),
);

// ---------- Contributions showcase ----------

const contributionBody = z.object({
  kind: z.enum(["aptiverse", "external"]),
  submissionId: z.string().min(1).max(64).optional(),
  title: z.string().trim().min(1).max(200).optional(),
  repoLabel: z.string().max(160).optional(),
  url: z.string().max(2048).nullable().optional(),
  statusLabel: z.string().max(80).optional(),
  visibility: itemVisibility.optional(),
});

router.get(
  "/api/v1/me/portfolio/contributions",
  requireAuth,
  asyncHandler(async (req, res) => {
    const item = await editorAggregate(req.user!.id, req.user!.name);
    res.json({ items: item.contributions });
  }),
);

router.get(
  "/api/v1/me/portfolio/contributions/available",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const [submissions, selected] = await Promise.all([
      db.submission.findMany({
        where: { contributorId: req.user!.id, taskId: { not: null } },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          status: true,
          task: { select: { id: true, title: true, skills: true } },
          evidence: { select: { id: true, shareRevoked: true } },
        },
      }),
      db.portfolioContribution.findMany({
        where: { portfolioId: portfolio.id },
        select: { submissionId: true },
      }),
    ]);
    const selectedIds = new Set(
      selected.map((s) => s.submissionId).filter(Boolean),
    );
    res.json({
      items: submissions
        .filter((s) => !selectedIds.has(s.id))
        .map((s) => ({
          submissionId: s.id,
          taskId: s.task?.id ?? null,
          title: s.task?.title ?? s.id,
          skills: s.task?.skills ?? [],
          status: s.status,
          verified:
            s.status === "accepted" &&
            Boolean(s.evidence) &&
            !s.evidence?.shareRevoked,
          evidenceId:
            s.status === "accepted" && s.evidence && !s.evidence.shareRevoked
              ? s.evidence.id
              : null,
        })),
    });
  }),
);

router.post(
  "/api/v1/me/portfolio/contributions",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(contributionBody, req.body);
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    let title = body.title ? cleanText(body.title) : "";
    if (body.kind === "aptiverse") {
      if (!body.submissionId) {
        throw new ValidationError(
          "SUBMISSION_REQUIRED",
          "submissionId is required for Aptiverse contributions.",
        );
      }
      const submission = await db.submission.findFirst({
        where: { id: body.submissionId, contributorId: req.user!.id },
        select: { task: { select: { title: true } } },
      });
      if (!submission) {
        throw new NotFoundError(
          "CONTRIBUTION_NOT_FOUND",
          "Contribution not found.",
        );
      }
      title = submission.task?.title ?? title;
    } else if (!title) {
      throw new ValidationError(
        "TITLE_REQUIRED",
        "External contributions need a title.",
      );
    }
    const count = await db.portfolioContribution.count({
      where: { portfolioId: portfolio.id },
    });
    try {
      const created = await db.portfolioContribution.create({
        data: {
          portfolioId: portfolio.id,
          kind: body.kind,
          submissionId:
            body.kind === "aptiverse" ? body.submissionId : null,
          title,
          repoLabel: body.repoLabel ? cleanText(body.repoLabel) : "",
          url: cleanUrl(body.url, "url"),
          statusLabel:
            body.kind === "external" && body.statusLabel
              ? cleanText(body.statusLabel)
              : "",
          visibility: body.visibility ?? "public",
          position: count,
        },
      });
      await db.portfolio.update({
        where: { id: portfolio.id },
        data: { version: { increment: 1 } },
      });
      res.status(201).json({ item: created });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError(
          "CONTRIBUTION_ALREADY_ADDED",
          "That contribution is already on your portfolio.",
        );
      }
      throw err;
    }
  }),
);

router.patch(
  "/api/v1/me/portfolio/contributions/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({
        repoLabel: z.string().max(160).optional(),
        url: z.string().max(2048).nullable().optional(),
        statusLabel: z.string().max(80).optional(),
        visibility: itemVisibility.optional(),
      }),
      req.body,
    );
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const existing = await db.portfolioContribution.findFirst({
      where: { id: String(req.params.id), portfolioId: portfolio.id },
      select: { kind: true },
    });
    if (!existing)
      throw new NotFoundError("CONTRIBUTION_NOT_FOUND", "Contribution not found.");
    await db.portfolioContribution.update({
      where: { id: String(req.params.id) },
      data: {
        ...(body.repoLabel !== undefined
          ? { repoLabel: cleanText(body.repoLabel) }
          : {}),
        ...(body.url !== undefined ? { url: cleanUrl(body.url, "url") } : {}),
        // Aptiverse contribution status is derived; never user-editable.
        ...(body.statusLabel !== undefined && existing.kind === "external"
          ? { statusLabel: cleanText(body.statusLabel) }
          : {}),
        ...(body.visibility !== undefined
          ? { visibility: body.visibility }
          : {}),
      },
    });
    await db.portfolio.update({
      where: { id: portfolio.id },
      data: { version: { increment: 1 } },
    });
    const item = await editorAggregate(req.user!.id, req.user!.name);
    res.json({
      item: item.contributions.find((c) => c.id === String(req.params.id)),
    });
  }),
);

router.delete(
  "/api/v1/me/portfolio/contributions/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const deleted = await db.portfolioContribution.deleteMany({
      where: { id: String(req.params.id), portfolioId: portfolio.id },
    });
    if (!deleted.count)
      throw new NotFoundError("CONTRIBUTION_NOT_FOUND", "Contribution not found.");
    await db.portfolio.update({
      where: { id: portfolio.id },
      data: { version: { increment: 1 } },
    });
    res.status(204).send();
  }),
);

// ---------- Evidence selection ----------

router.get(
  "/api/v1/me/portfolio/evidence",
  requireAuth,
  asyncHandler(async (req, res) => {
    const item = await editorAggregate(req.user!.id, req.user!.name);
    res.json({ items: item.evidence });
  }),
);

router.get(
  "/api/v1/me/portfolio/evidence/available",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const [evidence, selected] = await Promise.all([
      db.skillEvidence.findMany({
        where: { submission: { contributorId: req.user!.id } },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          visibility: true,
          shareRevoked: true,
          criteriaPassed: true,
          criteriaTotal: true,
          createdAt: true,
          submission: {
            select: {
              status: true,
              task: { select: { title: true, skills: true } },
              projectEnrollment: {
                select: { project: { select: { title: true } } },
              },
            },
          },
          reviewRequest: {
            select: { decision: { select: { outcome: true } } },
          },
        },
      }),
      db.portfolioEvidence.findMany({
        where: { portfolioId: portfolio.id },
        select: { evidenceId: true },
      }),
    ]);
    const selectedIds = new Set(selected.map((s) => s.evidenceId));
    res.json({
      items: evidence
        .filter((e) => !selectedIds.has(e.id))
        .map((e) => {
          const accepted =
            e.reviewRequest?.decision?.outcome === "ACCEPTED" ||
            (!e.reviewRequest && e.submission.status === "accepted");
          return {
            evidenceId: e.id,
            title:
              e.submission.task?.title ??
              e.submission.projectEnrollment?.project.title ??
              "Reviewed work",
            skills: e.submission.task?.skills ?? [],
            criteriaPassed: e.criteriaPassed,
            criteriaTotal: e.criteriaTotal,
            evidenceVisibility: e.visibility,
            revoked: e.shareRevoked,
            accepted,
            publiclyEligible:
              accepted && !e.shareRevoked && e.visibility !== "Private",
            issuedAt: e.createdAt.toISOString(),
          };
        }),
    });
  }),
);

router.post(
  "/api/v1/me/portfolio/evidence",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({
        evidenceId: z.string().min(1).max(64),
        visibility: itemVisibility.optional(),
      }),
      req.body,
    );
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const evidence = await db.skillEvidence.findFirst({
      where: {
        id: body.evidenceId.toUpperCase(),
        submission: { contributorId: req.user!.id },
      },
      select: { id: true },
    });
    if (!evidence) {
      throw new NotFoundError("EVIDENCE_NOT_FOUND", "Evidence not found.");
    }
    const count = await db.portfolioEvidence.count({
      where: { portfolioId: portfolio.id },
    });
    try {
      const created = await db.portfolioEvidence.create({
        data: {
          portfolioId: portfolio.id,
          evidenceId: evidence.id,
          visibility: body.visibility ?? "public",
          position: count,
        },
      });
      await db.portfolio.update({
        where: { id: portfolio.id },
        data: { version: { increment: 1 } },
      });
      res.status(201).json({ item: created });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError(
          "EVIDENCE_ALREADY_ADDED",
          "That evidence is already on your portfolio.",
        );
      }
      throw err;
    }
  }),
);

router.patch(
  "/api/v1/me/portfolio/evidence/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({ visibility: itemVisibility }),
      req.body,
    );
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    const updated = await db.portfolioEvidence.updateMany({
      where: { id: String(req.params.id), portfolioId: portfolio.id },
      data: { visibility: body.visibility },
    });
    if (!updated.count)
      throw new NotFoundError("EVIDENCE_NOT_FOUND", "Evidence not found.");
    await db.portfolio.update({
      where: { id: portfolio.id },
      data: { version: { increment: 1 } },
    });
    const item = await editorAggregate(req.user!.id, req.user!.name);
    res.json({
      item: item.evidence.find((e) => e.id === String(req.params.id)),
    });
  }),
);

router.delete(
  "/api/v1/me/portfolio/evidence/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const { portfolio } = await ownPortfolio(req.user!.id, req.user!.name);
    // Removes only the selection; the evidence record is untouched.
    const deleted = await db.portfolioEvidence.deleteMany({
      where: { id: String(req.params.id), portfolioId: portfolio.id },
    });
    if (!deleted.count)
      throw new NotFoundError("EVIDENCE_NOT_FOUND", "Evidence not found.");
    await db.portfolio.update({
      where: { id: portfolio.id },
      data: { version: { increment: 1 } },
    });
    res.status(204).send();
  }),
);

// ---------- Media ----------

const rawUpload = express.raw({
  type: ["image/png", "image/jpeg", "image/webp", "application/pdf"],
  limit: "3mb",
});

router.post(
  "/api/v1/me/media/:kind",
  requireAuth,
  sensitiveRateLimit,
  rawUpload,
  asyncHandler(async (req, res) => {
    const kind = String(req.params.kind) as MediaKind;
    if (!["avatar", "cover", "resume"].includes(kind)) {
      throw new ValidationError("INVALID_MEDIA_KIND", "Unknown media kind.");
    }
    const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const validated = validateMedia(kind, bytes);
    const { profile, portfolio } = await ownPortfolio(
      req.user!.id,
      req.user!.name,
    );
    const storageKey = newStorageKey(validated.extension);
    await localMediaStorage.put(storageKey, validated.bytes);
    const fileName = cleanText(
      String(req.headers["x-file-name"] ?? "").slice(0, 160),
    );
    const asset = await db.mediaAsset.create({
      data: {
        userId: req.user!.id,
        kind,
        mimeType: validated.mimeType,
        sizeBytes: validated.bytes.length,
        width: validated.width,
        height: validated.height,
        storageKey,
        fileName: fileName || (kind === "resume" ? "Resume.pdf" : ""),
      },
    });
    const previousId =
      kind === "avatar"
        ? profile.avatarMediaId
        : kind === "cover"
          ? profile.coverMediaId
          : portfolio.resumeMediaId;
    if (kind === "avatar") {
      // B08: keep Better Auth User.image in sync with the profile avatar.
      await db.user.update({
        where: { id: req.user!.id },
        data: { image: `/api/v1/media/${asset.id}` },
      });
    }
    if (kind === "avatar" || kind === "cover") {
      await db.userProfile.update({
        where: { userId: req.user!.id },
        data: {
          ...(kind === "avatar"
            ? { avatarMediaId: asset.id }
            : { coverMediaId: asset.id }),
          version: { increment: 1 },
        },
      });
    } else {
      await db.portfolio.update({
        where: { id: portfolio.id },
        data: { resumeMediaId: asset.id, version: { increment: 1 } },
      });
    }
    if (previousId && previousId !== asset.id) {
      const previous = await db.mediaAsset.findUnique({
        where: { id: previousId },
        select: { storageKey: true },
      });
      if (previous) {
        await db.mediaAsset.deleteMany({ where: { id: previousId } });
        await localMediaStorage.delete(previous.storageKey);
      }
    }
    res.status(201).json({
      item: {
        id: asset.id,
        kind: asset.kind,
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
        width: asset.width,
        height: asset.height,
        fileName: asset.fileName,
        url: `/api/v1/media/${asset.id}`,
      },
    });
  }),
);

router.delete(
  "/api/v1/me/media/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const asset = await db.mediaAsset.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!asset) throw new NotFoundError("MEDIA_NOT_FOUND", "Media not found.");
    await db.$transaction(async (tx) => {
      await tx.userProfile.updateMany({
        where: { userId: req.user!.id, avatarMediaId: asset.id },
        data: { avatarMediaId: null, version: { increment: 1 } },
      });
      await tx.userProfile.updateMany({
        where: { userId: req.user!.id, coverMediaId: asset.id },
        data: { coverMediaId: null, version: { increment: 1 } },
      });
      await tx.portfolio.updateMany({
        where: { userId: req.user!.id, resumeMediaId: asset.id },
        data: { resumeMediaId: null, version: { increment: 1 } },
      });
      // B08: clear the Better Auth avatar mirror if it pointed here.
      await tx.user.updateMany({
        where: { id: req.user!.id, image: `/api/v1/media/${asset.id}` },
        data: { image: null },
      });
      await tx.mediaAsset.delete({ where: { id: asset.id } });
    });
    await localMediaStorage.delete(asset.storageKey);
    res.status(204).send();
  }),
);

/**
 * Serve media bytes. Owner always; anyone else only when the asset is the
 * avatar/cover/resume of a published public-or-unlisted portfolio (resume
 * additionally requires resumeVisibility=public). Everything else is 404.
 */
router.get(
  "/api/v1/media/:id",
  optionalAuth,
  publicProfileRateLimit,
  asyncHandler(async (req, res) => {
    const asset = await db.mediaAsset.findUnique({
      where: { id: String(req.params.id) },
    });
    if (!asset) throw new NotFoundError("MEDIA_NOT_FOUND", "Media not found.");
    let allowed = req.user?.id === asset.userId;
    let cacheable = false;
    if (!allowed) {
      const [profile, portfolio] = await Promise.all([
        db.userProfile.findUnique({
          where: { userId: asset.userId },
          select: {
            visibility: true,
            restricted: true,
            avatarMediaId: true,
            coverMediaId: true,
          },
        }),
        db.portfolio.findUnique({
          where: { userId: asset.userId },
          select: {
            status: true,
            visibility: true,
            resumeMediaId: true,
            resumeVisibility: true,
          },
        }),
      ]);
      if (profile && portfolio && !profile.restricted) {
        const visibility = effectiveVisibility({
          profileVisibility: profile.visibility,
          portfolioVisibility: portfolio.visibility,
          restricted: profile.restricted,
          banned: false,
        });
        const referenced =
          (asset.kind === "avatar" && profile.avatarMediaId === asset.id) ||
          (asset.kind === "cover" && profile.coverMediaId === asset.id) ||
          (asset.kind === "resume" &&
            portfolio.resumeMediaId === asset.id &&
            portfolio.resumeVisibility === "public");
        allowed =
          referenced &&
          portfolio.status === "published" &&
          visibility !== "private";
        cacheable = allowed && visibility === "public";
      }
    }
    if (!allowed) throw new NotFoundError("MEDIA_NOT_FOUND", "Media not found.");
    const bytes = await localMediaStorage.get(asset.storageKey);
    if (!bytes) throw new NotFoundError("MEDIA_NOT_FOUND", "Media not found.");
    res.setHeader("Content-Type", asset.mimeType);
    res.setHeader("Content-Length", String(bytes.length));
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Disposition",
      asset.kind === "resume"
        ? `attachment; filename="${(asset.fileName || "Resume.pdf").replace(/"/g, "")}"`
        : "inline",
    );
    res.setHeader(
      "Cache-Control",
      cacheable ? "public, max-age=3600" : "private, no-store",
    );
    res.send(bytes);
  }),
);
