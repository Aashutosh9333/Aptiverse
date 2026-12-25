import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
  isUniqueViolation,
} from "../../shared/errors.js";
import { ensureProfileAndPortfolio } from "../profiles/core.js";
import {
  cleanMultiline,
  cleanText,
  cleanUrl,
  parseBody,
} from "../profiles/http.js";

// B04 professional records: education / experience / certifications /
// social links. User-owned (reusable by B05 resume flows), all
// self-reported — external records are never presented as verified, and a
// manually typed social link is never OAuth verification.

export const router = Router();

const itemVisibility = z.enum(["public", "private"]);
const dateField = z.string().datetime().nullable().optional();

async function bumpPortfolioVersion(userId: string, name: string) {
  const { portfolio } = await ensureProfileAndPortfolio(userId, name);
  await db.portfolio.update({
    where: { id: portfolio.id },
    data: { version: { increment: 1 } },
  });
}

function assertDateOrder(
  start: Date | null,
  end: Date | null,
  label: string,
): void {
  if (start && end && end < start) {
    throw new ValidationError(
      "INVALID_DATES",
      `${label} end cannot be before its start.`,
    );
  }
}

// ---------- Education ----------

const educationBody = z.object({
  institution: z.string().trim().min(1).max(200),
  degree: z.string().trim().min(1).max(200),
  fieldOfStudy: z.string().max(200).optional(),
  startYear: z.number().int().min(1950).max(2100).nullable().optional(),
  endYear: z.number().int().min(1950).max(2100).nullable().optional(),
  grade: z.string().max(60).optional(),
  subjects: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  description: z.string().max(2000).optional(),
  url: z.string().max(2048).nullable().optional(),
  visibility: itemVisibility.optional(),
});

function educationData(body: z.infer<typeof educationBody>) {
  if (
    body.startYear != null &&
    body.endYear != null &&
    body.endYear < body.startYear
  ) {
    throw new ValidationError(
      "INVALID_DATES",
      "Education end year cannot be before start year.",
    );
  }
  return {
    institution: cleanText(body.institution),
    degree: cleanText(body.degree),
    fieldOfStudy: body.fieldOfStudy ? cleanText(body.fieldOfStudy) : "",
    startYear: body.startYear ?? null,
    endYear: body.endYear ?? null,
    grade: body.grade ? cleanText(body.grade) : "",
    subjects: [...new Set((body.subjects ?? []).map(cleanText))].filter(Boolean),
    description: body.description ? cleanMultiline(body.description) : "",
    url: cleanUrl(body.url, "url"),
    visibility: body.visibility ?? "public",
  };
}

router.get(
  "/api/v1/me/education",
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await db.educationRecord.findMany({
      where: { userId: req.user!.id },
      orderBy: { position: "asc" },
    });
    res.json({ items: items.map(recordDto) });
  }),
);
router.post(
  "/api/v1/me/education",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(educationBody, req.body);
    const count = await db.educationRecord.count({
      where: { userId: req.user!.id },
    });
    const item = await db.educationRecord.create({
      data: { userId: req.user!.id, position: count, ...educationData(body) },
    });
    await bumpPortfolioVersion(req.user!.id, req.user!.name);
    res.status(201).json({ item: recordDto(item) });
  }),
);
router.patch(
  "/api/v1/me/education/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(educationBody.partial(), req.body);
    const existing = await db.educationRecord.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!existing)
      throw new NotFoundError("EDUCATION_NOT_FOUND", "Education record not found.");
    const merged = educationData({
      institution: body.institution ?? existing.institution,
      degree: body.degree ?? existing.degree,
      fieldOfStudy: body.fieldOfStudy ?? existing.fieldOfStudy,
      startYear: body.startYear === undefined ? existing.startYear : body.startYear,
      endYear: body.endYear === undefined ? existing.endYear : body.endYear,
      grade: body.grade ?? existing.grade,
      subjects: body.subjects ?? existing.subjects,
      description: body.description ?? existing.description,
      url: body.url === undefined ? existing.url : body.url,
      visibility:
        body.visibility ?? (existing.visibility as "public" | "private"),
    });
    const item = await db.educationRecord.update({
      where: { id: existing.id },
      data: merged,
    });
    await bumpPortfolioVersion(req.user!.id, req.user!.name);
    res.json({ item: recordDto(item) });
  }),
);
router.delete(
  "/api/v1/me/education/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const deleted = await db.educationRecord.deleteMany({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!deleted.count)
      throw new NotFoundError("EDUCATION_NOT_FOUND", "Education record not found.");
    await bumpPortfolioVersion(req.user!.id, req.user!.name);
    res.status(204).send();
  }),
);

// ---------- Experience ----------

const experienceBody = z.object({
  title: z.string().trim().min(1).max(200),
  organization: z.string().trim().min(1).max(200),
  location: z.string().max(160).optional(),
  employmentType: z.string().max(60).optional(),
  startDate: dateField,
  endDate: dateField,
  current: z.boolean().optional(),
  description: z.string().max(4000).optional(),
  url: z.string().max(2048).nullable().optional(),
  visibility: itemVisibility.optional(),
});

function experienceData(body: z.infer<typeof experienceBody>) {
  const startDate = body.startDate ? new Date(body.startDate) : null;
  const endDate = body.current
    ? null
    : body.endDate
      ? new Date(body.endDate)
      : null;
  assertDateOrder(startDate, endDate, "Experience");
  return {
    title: cleanText(body.title),
    organization: cleanText(body.organization),
    location: body.location ? cleanText(body.location) : "",
    employmentType: body.employmentType ? cleanText(body.employmentType) : "",
    startDate,
    endDate,
    current: body.current ?? false,
    description: body.description ? cleanMultiline(body.description) : "",
    url: cleanUrl(body.url, "url"),
    visibility: body.visibility ?? "public",
  };
}

router.get(
  "/api/v1/me/experience",
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await db.experienceRecord.findMany({
      where: { userId: req.user!.id },
      orderBy: { position: "asc" },
    });
    res.json({ items: items.map(recordDto) });
  }),
);
router.post(
  "/api/v1/me/experience",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(experienceBody, req.body);
    const count = await db.experienceRecord.count({
      where: { userId: req.user!.id },
    });
    const item = await db.experienceRecord.create({
      data: { userId: req.user!.id, position: count, ...experienceData(body) },
    });
    await bumpPortfolioVersion(req.user!.id, req.user!.name);
    res.status(201).json({ item: recordDto(item) });
  }),
);
router.patch(
  "/api/v1/me/experience/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(experienceBody.partial(), req.body);
    const existing = await db.experienceRecord.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!existing)
      throw new NotFoundError("EXPERIENCE_NOT_FOUND", "Experience record not found.");
    const item = await db.experienceRecord.update({
      where: { id: existing.id },
      data: experienceData({
        title: body.title ?? existing.title,
        organization: body.organization ?? existing.organization,
        location: body.location ?? existing.location,
        employmentType: body.employmentType ?? existing.employmentType,
        startDate:
          body.startDate === undefined
            ? (existing.startDate?.toISOString() ?? null)
            : body.startDate,
        endDate:
          body.endDate === undefined
            ? (existing.endDate?.toISOString() ?? null)
            : body.endDate,
        current: body.current ?? existing.current,
        description: body.description ?? existing.description,
        url: body.url === undefined ? existing.url : body.url,
        visibility:
          body.visibility ?? (existing.visibility as "public" | "private"),
      }),
    });
    await bumpPortfolioVersion(req.user!.id, req.user!.name);
    res.json({ item: recordDto(item) });
  }),
);
router.delete(
  "/api/v1/me/experience/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const deleted = await db.experienceRecord.deleteMany({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!deleted.count)
      throw new NotFoundError("EXPERIENCE_NOT_FOUND", "Experience record not found.");
    await bumpPortfolioVersion(req.user!.id, req.user!.name);
    res.status(204).send();
  }),
);

// ---------- Certifications ----------

const certificationBody = z.object({
  title: z.string().trim().min(1).max(200),
  issuer: z.string().trim().min(1).max(200),
  issuedAt: dateField,
  expiresAt: dateField,
  credentialId: z.string().max(160).optional(),
  credentialUrl: z.string().max(2048).nullable().optional(),
  visibility: itemVisibility.optional(),
});

function certificationData(body: z.infer<typeof certificationBody>) {
  const issuedAt = body.issuedAt ? new Date(body.issuedAt) : null;
  const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
  assertDateOrder(issuedAt, expiresAt, "Certification");
  return {
    title: cleanText(body.title),
    issuer: cleanText(body.issuer),
    issuedAt,
    expiresAt,
    credentialId: body.credentialId ? cleanText(body.credentialId) : "",
    credentialUrl: cleanUrl(body.credentialUrl, "credentialUrl"),
    visibility: body.visibility ?? "public",
  };
}

/** Professional records are always self-reported in B04. */
function recordDto<T extends object>(row: T) {
  return { ...row, verification: "self-reported" as const };
}

function certificationDto<T extends { expiresAt: Date | null }>(row: T) {
  return {
    ...row,
    expired: Boolean(row.expiresAt && row.expiresAt.getTime() < Date.now()),
    verification: "self-reported" as const,
  };
}

router.get(
  "/api/v1/me/certifications",
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await db.certificationRecord.findMany({
      where: { userId: req.user!.id },
      orderBy: { position: "asc" },
    });
    res.json({ items: items.map(certificationDto) });
  }),
);
router.post(
  "/api/v1/me/certifications",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(certificationBody, req.body);
    const count = await db.certificationRecord.count({
      where: { userId: req.user!.id },
    });
    const item = await db.certificationRecord.create({
      data: {
        userId: req.user!.id,
        position: count,
        ...certificationData(body),
      },
    });
    await bumpPortfolioVersion(req.user!.id, req.user!.name);
    res.status(201).json({ item: certificationDto(item) });
  }),
);
router.patch(
  "/api/v1/me/certifications/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(certificationBody.partial(), req.body);
    const existing = await db.certificationRecord.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!existing)
      throw new NotFoundError(
        "CERTIFICATION_NOT_FOUND",
        "Certification record not found.",
      );
    const item = await db.certificationRecord.update({
      where: { id: existing.id },
      data: certificationData({
        title: body.title ?? existing.title,
        issuer: body.issuer ?? existing.issuer,
        issuedAt:
          body.issuedAt === undefined
            ? (existing.issuedAt?.toISOString() ?? null)
            : body.issuedAt,
        expiresAt:
          body.expiresAt === undefined
            ? (existing.expiresAt?.toISOString() ?? null)
            : body.expiresAt,
        credentialId: body.credentialId ?? existing.credentialId,
        credentialUrl:
          body.credentialUrl === undefined
            ? existing.credentialUrl
            : body.credentialUrl,
        visibility:
          body.visibility ?? (existing.visibility as "public" | "private"),
      }),
    });
    await bumpPortfolioVersion(req.user!.id, req.user!.name);
    res.json({ item: certificationDto(item) });
  }),
);
router.delete(
  "/api/v1/me/certifications/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const deleted = await db.certificationRecord.deleteMany({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!deleted.count)
      throw new NotFoundError(
        "CERTIFICATION_NOT_FOUND",
        "Certification record not found.",
      );
    await bumpPortfolioVersion(req.user!.id, req.user!.name);
    res.status(204).send();
  }),
);

// ---------- Social links ----------

export const SOCIAL_PLATFORMS = [
  "github",
  "linkedin",
  "website",
  "twitter",
  "x",
  "youtube",
  "blog",
  "stackoverflow",
  "leetcode",
  "other",
] as const;

const PLATFORM_HOSTS: Record<string, string[]> = {
  github: ["github.com"],
  linkedin: ["linkedin.com"],
  twitter: ["twitter.com", "x.com"],
  x: ["x.com", "twitter.com"],
  youtube: ["youtube.com", "youtu.be"],
  stackoverflow: ["stackoverflow.com"],
  leetcode: ["leetcode.com"],
};

function socialLinkData(body: {
  platform: string;
  label?: string;
  url: string;
  visibility?: "public" | "private";
}) {
  const url = cleanUrl(body.url, "url");
  if (!url) throw new ValidationError("INVALID_URL", "url is required.");
  const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  const allowedHosts = PLATFORM_HOSTS[body.platform];
  if (allowedHosts && !allowedHosts.includes(host)) {
    throw new ValidationError(
      "INVALID_URL",
      `${body.platform} link must point to ${allowedHosts.join(" or ")}.`,
    );
  }
  return {
    platform: body.platform,
    label: body.label
      ? cleanText(body.label)
      : body.platform.replace(/^\w/, (c) => c.toUpperCase()),
    url,
    normalizedUrl: url.toLowerCase().replace(/\/$/, ""),
    // Manual entry is never account verification.
    verified: false,
    visibility: body.visibility ?? "public",
  };
}

const socialLinkBody = z.object({
  platform: z.enum(SOCIAL_PLATFORMS),
  label: z.string().trim().min(1).max(80).optional(),
  url: z.string().trim().min(1).max(2048),
  visibility: itemVisibility.optional(),
});

router.get(
  "/api/v1/me/social-links",
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await db.socialLink.findMany({
      where: { userId: req.user!.id },
      orderBy: { position: "asc" },
    });
    res.json({ items });
  }),
);
router.post(
  "/api/v1/me/social-links",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(socialLinkBody, req.body);
    const count = await db.socialLink.count({
      where: { userId: req.user!.id },
    });
    try {
      const item = await db.socialLink.create({
        data: {
          userId: req.user!.id,
          position: count,
          ...socialLinkData(body),
        },
      });
      await bumpPortfolioVersion(req.user!.id, req.user!.name);
      res.status(201).json({ item });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError(
          "SOCIAL_LINK_EXISTS",
          "That link is already on your profile.",
        );
      }
      throw err;
    }
  }),
);
router.patch(
  "/api/v1/me/social-links/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(socialLinkBody.partial(), req.body);
    const existing = await db.socialLink.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!existing)
      throw new NotFoundError("SOCIAL_LINK_NOT_FOUND", "Social link not found.");
    try {
      const item = await db.socialLink.update({
        where: { id: existing.id },
        data: socialLinkData({
          platform: body.platform ?? existing.platform,
          label: body.label ?? existing.label,
          url: body.url ?? existing.url,
          visibility:
            body.visibility ?? (existing.visibility as "public" | "private"),
        }),
      });
      await bumpPortfolioVersion(req.user!.id, req.user!.name);
      res.json({ item });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError(
          "SOCIAL_LINK_EXISTS",
          "That link is already on your profile.",
        );
      }
      throw err;
    }
  }),
);
router.delete(
  "/api/v1/me/social-links/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const deleted = await db.socialLink.deleteMany({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!deleted.count)
      throw new NotFoundError("SOCIAL_LINK_NOT_FOUND", "Social link not found.");
    await bumpPortfolioVersion(req.user!.id, req.user!.name);
    res.status(204).send();
  }),
);

const orderBody = z.object({
  ids: z.array(z.string().min(1).max(64)).max(200),
});

for (const [path, model] of [
  ["education", "educationRecord"],
  ["experience", "experienceRecord"],
  ["certifications", "certificationRecord"],
  ["social-links", "socialLink"],
] as const) {
  router.put(
    `/api/v1/me/${path}/order`,
    requireAuth,
    sensitiveRateLimit,
    asyncHandler(async (req, res) => {
      const body = parseBody(orderBody, req.body);
      const delegate = db[model] as typeof db.educationRecord;
      const existing = await delegate.findMany({
        where: { userId: req.user!.id },
        select: { id: true },
      });
      const existingIds = new Set(existing.map((r) => r.id));
      if (
        body.ids.length !== existingIds.size ||
        new Set(body.ids).size !== body.ids.length ||
        body.ids.some((id) => !existingIds.has(id))
      ) {
        throw new ValidationError(
          "INVALID_ORDER",
          "Order must list each of your items exactly once.",
        );
      }
      await db.$transaction(async (tx) => {
        const txDelegate = tx[model] as typeof tx.educationRecord;
        for (const [i, id] of body.ids.entries()) {
          await txDelegate.update({ where: { id }, data: { position: i } });
        }
      });
      await bumpPortfolioVersion(req.user!.id, req.user!.name);
      const items = await delegate.findMany({
        where: { userId: req.user!.id },
        orderBy: { position: "asc" },
      });
      res.json({ items });
    }),
  );
}

/**
 * Reusable resume data for B05: profile + records + claimed skills with
 * derived verification. Owner-only; nothing here is employer-visible.
 */
router.get(
  "/api/v1/me/resume-data",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { profile, portfolio } = await ensureProfileAndPortfolio(
      req.user!.id,
      req.user!.name,
    );
    const [education, experience, certifications, socialLinks, skills] =
      await Promise.all([
        db.educationRecord.findMany({
          where: { userId: req.user!.id },
          orderBy: { position: "asc" },
        }),
        db.experienceRecord.findMany({
          where: { userId: req.user!.id },
          orderBy: { position: "asc" },
        }),
        db.certificationRecord.findMany({
          where: { userId: req.user!.id },
          orderBy: { position: "asc" },
        }),
        db.socialLink.findMany({
          where: { userId: req.user!.id },
          orderBy: { position: "asc" },
        }),
        db.portfolioSkill.findMany({
          where: { portfolioId: portfolio.id },
          orderBy: { position: "asc" },
        }),
      ]);
    const { deriveSkillVerification, verificationFor } = await import(
      "../profiles/core.js"
    );
    const verification = await deriveSkillVerification(req.user!.id);
    res.json({
      item: {
        profile: {
          handle: profile.handle,
          displayName: profile.displayName,
          headline: profile.headline,
          summary: profile.summary,
          location: profile.location,
          availability: profile.availability,
          contactEmail: profile.contactEmail,
        },
        education,
        experience,
        certifications: certifications.map(certificationDto),
        socialLinks,
        skills: skills.map((s) => ({
          name: s.name,
          category: s.category,
          claimedLevel: s.claimedLevel,
          verification: verificationFor(verification, s.name),
        })),
        resumeMediaId: portfolio.resumeMediaId,
      },
    });
  }),
);
