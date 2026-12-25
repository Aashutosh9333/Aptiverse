import { createHmac } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import {
  contactRateLimit,
  handleRateLimit,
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
  buildSnapshot,
  publicDtoFromSnapshot,
  type PortfolioSnapshot,
} from "../portfolio/snapshot.js";
import {
  effectiveVisibility,
  ensureProfileAndPortfolio,
  handleProblem,
  normalizeHandle,
  profileAggregation,
  suggestHandle,
  VISIBILITIES,
} from "./core.js";
import { assertVersion, cleanMultiline, cleanText, parseBody } from "./http.js";

// B04 profiles API: handles, own profile, public profile reads, analytics
// beacons, contact/report. Public responses are explicit DTOs built from
// the published snapshot (see portfolio/snapshot.ts) — Prisma User/profile
// rows are never serialized publicly.

export const router = Router();

const HANDLE_RESERVATION_DAYS = 365;

async function handleAvailability(
  normalized: string,
  forUserId?: string,
): Promise<{ available: boolean; reason: string | null }> {
  const problem = handleProblem(normalized);
  if (problem) return { available: false, reason: problem };
  const [owner, history] = await Promise.all([
    db.userProfile.findUnique({
      where: { handle: normalized },
      select: { userId: true },
    }),
    db.handleHistory.findUnique({
      where: { oldHandle: normalized },
      select: { userId: true, reservedUntil: true },
    }),
  ]);
  if (owner && owner.userId !== forUserId)
    return { available: false, reason: "taken" };
  if (
    history &&
    history.userId !== forUserId &&
    history.reservedUntil.getTime() > Date.now()
  ) {
    return { available: false, reason: "reserved" };
  }
  return { available: true, reason: null };
}

router.get(
  "/api/v1/profiles/handle-availability",
  optionalAuth,
  handleRateLimit,
  asyncHandler(async (req, res) => {
    const { handle } = parseBody(
      z.object({ handle: z.string().min(1).max(64) }),
      req.query,
    );
    const normalized = normalizeHandle(handle);
    const result = await handleAvailability(normalized, req.user?.id);
    res.json({ handle: normalized, ...result });
  }),
);

router.patch(
  "/api/v1/me/handle",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({ handle: z.string().min(1).max(64) }),
      req.body,
    );
    const normalized = normalizeHandle(body.handle);
    const problem = handleProblem(normalized);
    if (problem) {
      throw new ValidationError(
        "INVALID_HANDLE",
        `Handle is not valid: ${problem.replace(/_/g, " ")}.`,
        { reason: problem },
      );
    }
    const { profile } = await ensureProfileAndPortfolio(
      req.user!.id,
      req.user!.name,
    );
    if (profile.handle === normalized) {
      res.json({ item: { handle: normalized, changed: false } });
      return;
    }
    const availability = await handleAvailability(normalized, req.user!.id);
    if (!availability.available) {
      throw new ConflictError(
        "HANDLE_TAKEN",
        "That handle is not available.",
        { reason: availability.reason },
      );
    }
    try {
      const updated = await db.$transaction(async (tx) => {
        if (profile.handle) {
          await tx.handleHistory.upsert({
            where: { oldHandle: profile.handle },
            update: {
              userId: req.user!.id,
              newHandle: normalized,
              reservedUntil: new Date(
                Date.now() + HANDLE_RESERVATION_DAYS * 86_400_000,
              ),
            },
            create: {
              userId: req.user!.id,
              oldHandle: profile.handle,
              newHandle: normalized,
              reservedUntil: new Date(
                Date.now() + HANDLE_RESERVATION_DAYS * 86_400_000,
              ),
            },
          });
        }
        // Reclaiming one of my own old handles clears its redirect row.
        await tx.handleHistory.deleteMany({
          where: { oldHandle: normalized, userId: req.user!.id },
        });
        return tx.userProfile.update({
          where: { userId: req.user!.id },
          data: { handle: normalized, version: { increment: 1 } },
          select: { handle: true, version: true },
        });
      });
      res.json({ item: { ...updated, changed: true } });
    } catch (err) {
      // Concurrent claim race: the DB unique constraint is the backstop.
      if (isUniqueViolation(err)) {
        throw new ConflictError("HANDLE_TAKEN", "That handle is not available.");
      }
      throw err;
    }
  }),
);

function profileDto(
  profile: Awaited<ReturnType<typeof ensureProfileAndPortfolio>>["profile"],
  user: { name: string; email: string },
) {
  return {
    handle: profile.handle,
    suggestedHandle: profile.handle
      ? null
      : suggestHandle(profile.displayName || user.name || user.email),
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
    // Private fields are owner-only (this DTO is only served to the owner).
    contactEmail: profile.contactEmail,
    showContactEmail: profile.showContactEmail,
    allowContact: profile.allowContact,
    visibility: profile.visibility,
    restricted: profile.restricted,
    version: profile.version,
    updatedAt: profile.updatedAt.toISOString(),
  };
}

router.get(
  "/api/v1/me/profile",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { profile } = await ensureProfileAndPortfolio(
      req.user!.id,
      req.user!.name,
    );
    res.json({ item: profileDto(profile, req.user!) });
  }),
);

const profilePatchSchema = z.object({
  displayName: z.string().max(100).optional(),
  headline: z.string().max(160).optional(),
  summary: z.string().max(300).optional(),
  about: z.string().max(4000).optional(),
  location: z.string().max(120).optional(),
  availability: z
    .enum(["Open to Opportunities", "Open to Freelance", "Not Looking"])
    .optional(),
  currentFocus: z.string().max(120).optional(),
  preferredStack: z.string().max(120).optional(),
  focusTags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  contactEmail: z
    .string()
    .trim()
    .max(254)
    .email()
    .nullable()
    .optional(),
  showContactEmail: z.boolean().optional(),
  allowContact: z.boolean().optional(),
  visibility: z.enum(VISIBILITIES).optional(),
  version: z.number().int().min(1).optional(),
});

router.patch(
  "/api/v1/me/profile",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(profilePatchSchema, req.body);
    const { profile } = await ensureProfileAndPortfolio(
      req.user!.id,
      req.user!.name,
    );
    assertVersion(profile.version, body.version);
    const data: Record<string, unknown> = { version: { increment: 1 } };
    if (body.displayName !== undefined)
      data.displayName = cleanText(body.displayName);
    if (body.headline !== undefined) data.headline = cleanText(body.headline);
    if (body.summary !== undefined) data.summary = cleanMultiline(body.summary);
    if (body.about !== undefined) data.about = cleanMultiline(body.about);
    if (body.location !== undefined) data.location = cleanText(body.location);
    if (body.availability !== undefined) data.availability = body.availability;
    if (body.currentFocus !== undefined)
      data.currentFocus = cleanText(body.currentFocus);
    if (body.preferredStack !== undefined)
      data.preferredStack = cleanText(body.preferredStack);
    if (body.focusTags !== undefined)
      data.focusTags = [...new Set(body.focusTags.map(cleanText))].filter(
        Boolean,
      );
    if (body.contactEmail !== undefined)
      data.contactEmail = body.contactEmail?.toLowerCase() ?? null;
    if (body.showContactEmail !== undefined)
      data.showContactEmail = body.showContactEmail;
    if (body.allowContact !== undefined) data.allowContact = body.allowContact;
    if (body.visibility !== undefined) data.visibility = body.visibility;
    const updated = await db.userProfile.update({
      where: { userId: req.user!.id },
      data,
    });
    res.json({ item: profileDto(updated, req.user!) });
  }),
);

router.get(
  "/api/v1/me/profile/summary",
  requireAuth,
  asyncHandler(async (req, res) => {
    await ensureProfileAndPortfolio(req.user!.id, req.user!.name);
    res.json({ item: await profileAggregation(req.user!.id) });
  }),
);

// ---------- Public reads ----------

interface ResolvedPublic {
  ownerId: string;
  handle: string;
  visibility: string;
  status: string;
  snapshot: PortfolioSnapshot | null;
  publishedAt: Date | null;
  restricted: boolean;
}

/**
 * Resolve a handle to its public state. Old handles redirect (308) to the
 * current handle while reserved. Restriction/ban looks exactly like
 * not-found; private/unpublished are distinct states (handles are a public
 * namespace — availability checks already reveal existence) but no content
 * field is ever included in those responses.
 */
async function resolvePublicHandle(
  rawHandle: string,
  req: Request,
  res: Response,
): Promise<ResolvedPublic | null> {
  const handle = normalizeHandle(rawHandle);
  const profile = await db.userProfile.findUnique({
    where: { handle },
    select: {
      userId: true,
      handle: true,
      visibility: true,
      restricted: true,
      user: {
        select: {
          banned: true, banExpires: true,
          accountLifecycle: { select: { state: true } },
        },
      },
    },
  });
  if (!profile) {
    const history = await db.handleHistory.findUnique({
      where: { oldHandle: handle },
      select: { userId: true, reservedUntil: true },
    });
    if (history && history.reservedUntil.getTime() > Date.now()) {
      const current = await db.userProfile.findUnique({
        where: { userId: history.userId },
        select: { handle: true },
      });
      if (current?.handle && current.handle !== handle) {
        const target = req.path.replace(
          /\/profiles\/[^/]+/,
          `/profiles/${current.handle}`,
        );
        res.setHeader("Location", target);
        res.status(308).json({
          success: false,
          error: "HANDLE_MOVED",
          message: "This handle moved.",
          redirectTo: target,
          handle: current.handle,
        });
        return null;
      }
    }
    throw new NotFoundError(
      "PROFILE_NOT_FOUND",
      "No published portfolio exists for this handle.",
    );
  }
  const portfolio = await db.portfolio.findUnique({
    where: { userId: profile.userId },
    select: {
      status: true,
      visibility: true,
      publishedSnapshot: true,
      publishedAt: true,
    },
  });
  const banned = Boolean(
    profile.user.banned &&
      (!profile.user.banExpires ||
        profile.user.banExpires.getTime() > Date.now()),
  );
  const lifecycleState = profile.user.accountLifecycle?.state ?? "active";
  if (profile.restricted || banned || !portfolio || lifecycleState !== "active") {
    throw new NotFoundError(
      "PROFILE_NOT_FOUND",
      "No published portfolio exists for this handle.",
    );
  }
  const visibility = effectiveVisibility({
    profileVisibility: profile.visibility,
    portfolioVisibility: portfolio.visibility,
    restricted: profile.restricted,
    banned,
  });
  return {
    ownerId: profile.userId,
    handle: profile.handle ?? handle,
    visibility,
    status: portfolio.status,
    snapshot: portfolio.publishedSnapshot as PortfolioSnapshot | null,
    publishedAt: portfolio.publishedAt,
    restricted: profile.restricted,
  };
}

function assertPubliclyViewable(resolved: ResolvedPublic): void {
  if (resolved.visibility === "private") {
    throw new NotFoundError(
      "PROFILE_PRIVATE",
      "This portfolio is private.",
    );
  }
  if (resolved.status !== "published" || !resolved.snapshot) {
    throw new NotFoundError(
      "PROFILE_UNPUBLISHED",
      "This portfolio is not currently published.",
    );
  }
}

function setPublicCache(res: Response, visibility: string): void {
  // Public published DTOs may be cached briefly; unlisted/private never.
  // Privacy changes take effect within the TTL for shared caches and
  // immediately for origin reads (documented in privacy-model.md).
  if (visibility === "public") {
    res.setHeader(
      "Cache-Control",
      "public, max-age=60, stale-while-revalidate=300",
    );
  } else {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
  }
}

router.get(
  "/api/v1/profiles/:handle",
  optionalAuth,
  publicProfileRateLimit,
  asyncHandler(async (req, res) => {
    const resolved = await resolvePublicHandle(
      String(req.params.handle),
      req,
      res,
    );
    if (!resolved) return;
    assertPubliclyViewable(resolved);
    const dto = await publicDtoFromSnapshot(
      resolved.ownerId,
      resolved.snapshot as PortfolioSnapshot,
      {
        publishedAt: resolved.publishedAt?.toISOString() ?? null,
        visibility: resolved.visibility,
      },
    );
    setPublicCache(res, resolved.visibility);
    res.json({
      item: {
        handle: dto.profile.handle,
        displayName: dto.profile.displayName,
        headline: dto.profile.headline,
        summary: dto.profile.summary,
        location: dto.profile.location,
        availability: dto.profile.availability,
        avatarUrl: dto.profile.avatarUrl,
        visibility: dto.visibility,
        indexable: dto.indexable,
        publishedAt: dto.publishedAt,
        metrics: dto.metrics,
        skills: dto.skills,
      },
    });
  }),
);

router.get(
  "/api/v1/public/profiles",
  publicProfileRateLimit,
  asyncHandler(async (req, res) => {
    // Sitemap feed: ONLY public + published + unrestricted profiles.
    const { limit, cursor } = parseBody(
      z.object({
        limit: z.coerce.number().int().min(1).max(500).optional().default(100),
        cursor: z.string().max(64).optional(),
      }),
      req.query,
    );
    const rows = await db.portfolio.findMany({
      where: {
        status: "published",
        visibility: "public",
        user: {
          banned: false,
          accountLifecycle: { isNot: { state: { not: "active" } } },
          privacyPreference: { isNot: { searchDiscoverable: false } },
          profile: {
            visibility: "public",
            restricted: false,
            handle: { not: null },
            ...(cursor ? { handle: { gt: cursor } } : {}),
          },
        },
      },
      orderBy: { user: { profile: { handle: "asc" } } },
      take: limit,
      select: {
        publishedAt: true,
        updatedAt: true,
        user: { select: { profile: { select: { handle: true } } } },
      },
    });
    const items = rows
      .map((r) => ({
        handle: r.user.profile?.handle as string,
        publishedAt: r.publishedAt?.toISOString() ?? null,
        updatedAt: r.updatedAt.toISOString(),
      }))
      .filter((r) => r.handle);
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json({
      items,
      meta: {
        nextCursor:
          items.length === limit ? items[items.length - 1].handle : null,
      },
    });
  }),
);

router.get(
  "/api/v1/public/profiles/:handle",
  optionalAuth,
  publicProfileRateLimit,
  asyncHandler(async (req, res) => {
    const resolved = await resolvePublicHandle(
      String(req.params.handle),
      req,
      res,
    );
    if (!resolved) return;
    assertPubliclyViewable(resolved);
    const dto = await publicDtoFromSnapshot(
      resolved.ownerId,
      resolved.snapshot as PortfolioSnapshot,
      {
        publishedAt: resolved.publishedAt?.toISOString() ?? null,
        visibility: resolved.visibility,
      },
    );
    setPublicCache(res, resolved.visibility);
    res.json({ item: dto });
  }),
);

router.get(
  "/api/v1/public/profiles/:handle/projects",
  optionalAuth,
  publicProfileRateLimit,
  asyncHandler(async (req, res) => {
    const resolved = await resolvePublicHandle(
      String(req.params.handle),
      req,
      res,
    );
    if (!resolved) return;
    assertPubliclyViewable(resolved);
    const dto = await publicDtoFromSnapshot(
      resolved.ownerId,
      resolved.snapshot as PortfolioSnapshot,
      {
        publishedAt: resolved.publishedAt?.toISOString() ?? null,
        visibility: resolved.visibility,
      },
    );
    setPublicCache(res, resolved.visibility);
    res.json({ items: dto.projects });
  }),
);

router.get(
  "/api/v1/public/profiles/:handle/evidence",
  optionalAuth,
  publicProfileRateLimit,
  asyncHandler(async (req, res) => {
    const resolved = await resolvePublicHandle(
      String(req.params.handle),
      req,
      res,
    );
    if (!resolved) return;
    assertPubliclyViewable(resolved);
    const dto = await publicDtoFromSnapshot(
      resolved.ownerId,
      resolved.snapshot as PortfolioSnapshot,
      {
        publishedAt: resolved.publishedAt?.toISOString() ?? null,
        visibility: resolved.visibility,
      },
    );
    setPublicCache(res, resolved.visibility);
    res.json({ items: dto.evidence });
  }),
);

// ---------- Analytics beacons + contact/report ----------

const BOT_UA =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|headless|lighthouse|pingdom|uptime|curl|wget|python-requests/i;

function utcDay(now = new Date()): Date {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

/**
 * Daily-salted dedupe hash. The salt rotates every UTC day, so receipts
 * cannot track a visitor across days; no raw IP/UA is stored anywhere.
 */
export function visitorHash(req: Request, day: Date): string {
  const secret = env.BETTER_AUTH_SECRET ?? "aptiverse-analytics-dev";
  const dayKey = day.toISOString().slice(0, 10);
  return createHmac("sha256", `${secret}:${dayKey}`)
    .update(`${req.ip ?? "unknown"}|${req.headers["user-agent"] ?? ""}`)
    .digest("hex");
}

const INTERACTION_COLUMNS = {
  project_click: "projectClicks",
  evidence_click: "evidenceClicks",
  contact_click: "contactClicks",
  share_click: "shareClicks",
  resume_click: "resumeClicks",
} as const;

async function recordInteraction(
  req: Request,
  resolved: ResolvedPublic,
  kind: "view" | keyof typeof INTERACTION_COLUMNS,
): Promise<{ counted: boolean }> {
  const ua = req.headers["user-agent"] ?? "";
  if (BOT_UA.test(ua)) return { counted: false };
  // The owner viewing their own portfolio never counts.
  if (req.user?.id === resolved.ownerId) return { counted: false };
  const portfolio = await db.portfolio.findUniqueOrThrow({
    where: { userId: resolved.ownerId },
    select: { id: true },
  });
  const day = utcDay();
  const hash = visitorHash(req, day);
  return db.$transaction(async (tx) => {
    const receipt = await tx.portfolioViewReceipt.createMany({
      data: [{ portfolioId: portfolio.id, day, kind, visitorHash: hash }],
      skipDuplicates: true,
    });
    const isNewVisitorKind = receipt.count > 0;
    if (kind === "view") {
      await tx.portfolioViewDaily.upsert({
        where: { portfolioId_day: { portfolioId: portfolio.id, day } },
        update: {
          views: { increment: 1 },
          ...(isNewVisitorKind ? { uniqueVisitors: { increment: 1 } } : {}),
        },
        create: {
          portfolioId: portfolio.id,
          day,
          views: 1,
          uniqueVisitors: isNewVisitorKind ? 1 : 0,
        },
      });
      return { counted: true };
    }
    if (!isNewVisitorKind) return { counted: false };
    const column = INTERACTION_COLUMNS[kind];
    await tx.portfolioViewDaily.upsert({
      where: { portfolioId_day: { portfolioId: portfolio.id, day } },
      update: { [column]: { increment: 1 } },
      create: { portfolioId: portfolio.id, day, [column]: 1 },
    });
    return { counted: true };
  });
}

router.post(
  "/api/v1/public/profiles/:handle/view",
  optionalAuth,
  publicProfileRateLimit,
  asyncHandler(async (req, res) => {
    const resolved = await resolvePublicHandle(
      String(req.params.handle),
      req,
      res,
    );
    if (!resolved) return;
    assertPubliclyViewable(resolved);
    res.json({ ok: true, ...(await recordInteraction(req, resolved, "view")) });
  }),
);

router.post(
  "/api/v1/public/profiles/:handle/interactions",
  optionalAuth,
  publicProfileRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({
        kind: z.enum([
          "project_click",
          "evidence_click",
          "contact_click",
          "share_click",
          "resume_click",
        ]),
      }),
      req.body,
    );
    const resolved = await resolvePublicHandle(
      String(req.params.handle),
      req,
      res,
    );
    if (!resolved) return;
    assertPubliclyViewable(resolved);
    res.json({
      ok: true,
      ...(await recordInteraction(req, resolved, body.kind)),
    });
  }),
);

router.post(
  "/api/v1/public/profiles/:handle/contact",
  optionalAuth,
  contactRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({
        name: z.string().trim().min(1).max(100),
        email: z.string().trim().max(254).email(),
        message: z.string().trim().min(1).max(4000),
      }),
      req.body,
    );
    const resolved = await resolvePublicHandle(
      String(req.params.handle),
      req,
      res,
    );
    if (!resolved) return;
    assertPubliclyViewable(resolved);
    const snapshot = resolved.snapshot as PortfolioSnapshot;
    if (!snapshot.profile.allowContact) {
      throw new ValidationError(
        "CONTACT_DISABLED",
        "This developer is not accepting contact messages.",
      );
    }
    const portfolio = await db.portfolio.findUniqueOrThrow({
      where: { userId: resolved.ownerId },
      select: { id: true },
    });
    await db.$transaction([
      db.portfolioContactMessage.create({
        data: {
          portfolioId: portfolio.id,
          senderName: cleanText(body.name),
          senderEmail: body.email.toLowerCase(),
          message: cleanMultiline(body.message),
        },
      }),
      db.notification.create({
        data: {
          userId: resolved.ownerId,
          text: `New portfolio contact message from ${cleanText(body.name)}`,
          href: "/portfolio",
          type: "portfolio_contact",
        },
      }),
    ]);
    res.status(201).json({ ok: true });
  }),
);

router.post(
  "/api/v1/public/profiles/:handle/report",
  optionalAuth,
  contactRateLimit,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({ reason: z.string().trim().min(3).max(1000) }),
      req.body,
    );
    const resolved = await resolvePublicHandle(
      String(req.params.handle),
      req,
      res,
    );
    if (!resolved) return;
    assertPubliclyViewable(resolved);
    const portfolio = await db.portfolio.findUniqueOrThrow({
      where: { userId: resolved.ownerId },
      select: { id: true },
    });
    await db.portfolioReport.create({
      data: {
        portfolioId: portfolio.id,
        reporterId: req.user?.id ?? null,
        reason: cleanMultiline(body.reason),
      },
    });
    res.status(201).json({ ok: true });
  }),
);

// Re-exported for the portfolio module's preview (draft DTO, owner-only).
export { buildSnapshot };
