import { Router, type Request } from "express";
import { z } from "zod";
import {
  emailConfigured,
  githubConfigured,
  googleConfigured,
} from "../../config/env.js";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import {
  messagingSafetyRateLimit,
  sensitiveRateLimit,
} from "../../middleware/rate-limit.js";
import {
  ConflictError,
  ForbiddenError,
  ValidationError,
} from "../../shared/errors.js";
import {
  blockUser,
  listBlocks,
  patchMyPreferences,
  unblockUser,
} from "../messaging/service.js";
import { ensureProfileAndPortfolio, VISIBILITIES } from "../profiles/core.js";
import {
  assertTimezone,
  ensureSettings,
  ESSENTIAL_CATEGORIES,
  isQuietNow,
  NOTIFICATION_CATEGORIES,
  recordSecurityEvent,
  SUPPORTED_LANGUAGES,
} from "./core.js";

// B08 settings API. Identity only from the Better Auth session; every
// handler is owner-scoped. PATCH bodies are strict allowlists (mass
// assignment of role/verification/evidence/security flags is rejected by
// Zod .strict()). DTOs never include hashes, tokens or internal keys.

export const router = Router();

export function actorOf(req: Request) {
  return {
    id: req.user!.id,
    name: req.user!.name,
    role: req.user!.role,
    isAnonymous: req.user!.isAnonymous,
  };
}

export function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body ?? {});
  if (!result.success) {
    throw new ValidationError(
      "VALIDATION_ERROR",
      result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    );
  }
  return result.data;
}

function assertRegistered(req: Request): void {
  if (req.user!.isAnonymous) {
    throw new ForbiddenError(
      "ACCOUNT_REQUIRED",
      "Create a free account to manage settings. Guest preferences stay on this device.",
    );
  }
}

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

export async function settingsBootstrap(req: Request) {
  const userId = req.user!.id;
  const [{ profile, portfolio }, settings, user, accounts, messaging] =
    await Promise.all([
      ensureProfileAndPortfolio(userId, req.user!.name),
      ensureSettings(userId),
      db.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          id: true, name: true, email: true, emailVerified: true,
          image: true, role: true, twoFactorEnabled: true, createdAt: true,
        },
      }),
      db.account.findMany({
        where: { userId },
        select: { providerId: true, createdAt: true, scope: true },
      }),
      db.messagingPreference.findUnique({ where: { userId } }),
    ]);
  const providers = accounts.map((a) => a.providerId);
  return {
    account: {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      image: user.image,
      role: user.role,
      memberSince: iso(user.createdAt),
      lifecycleState: settings.lifecycle.state,
      deletionScheduledAt: iso(settings.lifecycle.deletionScheduledAt),
    },
    general: {
      name: user.name,
      displayName: profile.displayName,
      handle: profile.handle,
      headline: profile.headline,
      bio: profile.summary,
      location: profile.location,
      avatarMediaId: profile.avatarMediaId,
      profileVersion: profile.version,
    },
    appearance: {
      theme: settings.preference.theme,
      density: settings.preference.density,
      sidebar: settings.preference.sidebar,
      reduceMotion: settings.preference.reduceMotion,
    },
    localization: {
      language: settings.preference.language,
      supportedLanguages: [...SUPPORTED_LANGUAGES],
      timezone: settings.preference.timezone,
      dateFormat: settings.preference.dateFormat,
      timeFormat: settings.preference.timeFormat,
      weekStartsOn: settings.preference.weekStartsOn,
    },
    accessibility: {
      fontScale: settings.preference.fontScale,
      highContrast: settings.preference.highContrast,
      focusHighlight: settings.preference.focusHighlight,
      screenReaderHints: settings.preference.screenReaderHints,
    },
    privacy: {
      profileVisibility: profile.visibility,
      portfolioVisibility: portfolio.visibility,
      portfolioStatus: portfolio.status,
      showContactEmail: profile.showContactEmail,
      allowContact: profile.allowContact,
      activityVisibility: settings.privacy.activityVisibility,
      learningVisibility: settings.privacy.learningVisibility,
      locationVisible: settings.privacy.locationVisible,
      searchDiscoverable: settings.privacy.searchDiscoverable,
      recruiterDiscoverable: settings.privacy.recruiterDiscoverable,
      evidenceDefaultVisibility: settings.privacy.evidenceDefaultVisibility,
    },
    notifications: {
      matrix: Object.fromEntries(
        settings.notifications.map((n) => [
          n.category,
          { inApp: n.inApp, email: n.email, push: n.push },
        ]),
      ),
      essentialCategories: [...ESSENTIAL_CATEGORIES],
      channels: {
        inApp: { available: true },
        email: {
          available: emailConfigured,
          reason: emailConfigured ? null : "Email delivery is not configured on this deployment; the preference is stored.",
        },
        push: {
          available: false,
          reason: "Push delivery is not available yet; the preference is stored for when it launches.",
        },
      },
      schedule: {
        quietEnabled: settings.schedule.quietEnabled,
        quietStart: settings.schedule.quietStart,
        quietEnd: settings.schedule.quietEnd,
        digest: settings.schedule.digest,
        quietNow: isQuietNow(settings.schedule, settings.preference.timezone),
        schedulerAvailable: false,
      },
    },
    messaging: messaging
      ? {
          directMessages: messaging.directMessages,
          recruiterMessages: messaging.recruiterMessages,
          groupInvitations: messaging.groupInvitations,
          messageRequests: messaging.messageRequests,
          presenceVisibility: messaging.presenceVisibility,
          readReceipts: messaging.readReceipts,
          typingIndicators: messaging.typingIndicators,
          messageNotifications: messaging.messageNotifications,
        }
      : {
          directMessages: "connections", recruiterMessages: "connections",
          groupInvitations: "connections", messageRequests: true,
          presenceVisibility: "connections", readReceipts: true,
          typingIndicators: true, messageNotifications: true,
        },
    learning: {
      dailyGoalMinutes: settings.learning.dailyGoalMinutes,
      weeklyGoalHours: settings.learning.weeklyGoalHours,
      difficulty: settings.learning.difficulty,
      focusPathSlug: settings.learning.focusPathSlug,
      interests: settings.learning.interests,
      remindersEnabled: settings.learning.remindersEnabled,
      reminderTime: settings.learning.reminderTime,
      streakProtection: settings.learning.streakProtection,
    },
    developer: {
      editorTheme: settings.developer.editorTheme,
      fontSize: settings.developer.fontSize,
      tabSize: settings.developer.tabSize,
      wordWrap: settings.developer.wordWrap,
      minimap: settings.developer.minimap,
      lineNumbers: settings.developer.lineNumbers,
      defaultLanguage: settings.developer.defaultLanguage,
      keyboardMode: settings.developer.keyboardMode,
    },
    career: {
      openToOpportunities: settings.career.openToOpportunities,
      desiredRoles: settings.career.desiredRoles,
      workModes: settings.career.workModes,
      locations: settings.career.locations,
      salaryMin: settings.career.salaryMin,
      salaryMax: settings.career.salaryMax,
      currency: settings.career.currency,
      salaryVisible: settings.career.salaryVisible,
      jobAlertsEnabled: settings.career.jobAlertsEnabled,
      recruiterDiscoverable: settings.privacy.recruiterDiscoverable,
    },
    security: {
      hasPassword: providers.includes("credential"),
      twoFactorEnabled: user.twoFactorEnabled,
      emailVerified: user.emailVerified,
      providers: {
        google: { configured: googleConfigured, connected: providers.includes("google") },
        github: { configured: githubConfigured, connected: providers.includes("github") },
        linkedin: { configured: false, connected: false },
      },
      passkeys: { available: false, reason: "Passkeys are not available on this deployment yet." },
      phone: { available: false, reason: "Phone sign-in is not available on this deployment yet." },
      emailDeliveryConfigured: emailConfigured,
    },
    versions: {
      preference: settings.preference.version,
      privacy: settings.privacy.version,
      schedule: settings.schedule.version,
      developer: settings.developer.version,
      learning: settings.learning.version,
      career: settings.career.version,
    },
  };
}

router.get(
  "/api/v1/me/settings",
  requireAuth,
  asyncHandler(async (req, res) => {
    assertRegistered(req);
    res.json({ item: await settingsBootstrap(req) });
  }),
);

// ---------- Category PATCH (strict allowlists, optimistic concurrency) ----------

const audience = z.enum(["everyone", "connections", "nobody"]);
const visibility = z.enum(VISIBILITIES);
const memberVisibility = z.enum(["public", "members", "private"]);
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM");
const cleanList = (max: number, len: number) =>
  z.array(z.string().trim().min(1).max(len)).max(max)
    .transform((v) => [...new Set(v)]);

const categorySchemas = {
  general: z.object({
    name: z.string().trim().min(1).max(100).optional(),
    displayName: z.string().trim().max(100).optional(),
    headline: z.string().trim().max(160).optional(),
    bio: z.string().trim().max(300).optional(),
    location: z.string().trim().max(120).optional(),
    version: z.number().int().min(1).optional(),
  }).strict(),
  appearance: z.object({
    theme: z.enum(["SYSTEM", "LIGHT", "DARK"]).optional(),
    density: z.enum(["comfortable", "compact"]).optional(),
    sidebar: z.enum(["expanded", "collapsed", "remember"]).optional(),
    reduceMotion: z.boolean().optional(),
    version: z.number().int().min(1).optional(),
  }).strict(),
  localization: z.object({
    language: z.enum(SUPPORTED_LANGUAGES).optional(),
    timezone: z.string().min(1).max(64).optional(),
    dateFormat: z.enum(["DD MMM YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]).optional(),
    timeFormat: z.enum(["12h", "24h"]).optional(),
    weekStartsOn: z.enum(["monday", "sunday", "saturday"]).optional(),
    version: z.number().int().min(1).optional(),
  }).strict(),
  accessibility: z.object({
    fontScale: z.number().int().min(80).max(150).optional(),
    highContrast: z.boolean().optional(),
    focusHighlight: z.boolean().optional(),
    screenReaderHints: z.boolean().optional(),
    reduceMotion: z.boolean().optional(),
    version: z.number().int().min(1).optional(),
  }).strict(),
  privacy: z.object({
    profileVisibility: visibility.optional(),
    portfolioVisibility: visibility.optional(),
    showContactEmail: z.boolean().optional(),
    allowContact: z.boolean().optional(),
    activityVisibility: memberVisibility.optional(),
    learningVisibility: memberVisibility.optional(),
    locationVisible: z.boolean().optional(),
    searchDiscoverable: z.boolean().optional(),
    recruiterDiscoverable: z.boolean().optional(),
    evidenceDefaultVisibility: memberVisibility.optional(),
    version: z.number().int().min(1).optional(),
  }).strict(),
  notifications: z.object({
    matrix: z.partialRecord(
      z.enum(NOTIFICATION_CATEGORIES),
      z.object({
        inApp: z.boolean().optional(),
        email: z.boolean().optional(),
        push: z.boolean().optional(),
      }).strict(),
    ).optional(),
  }).strict(),
  "notification-schedule": z.object({
    quietEnabled: z.boolean().optional(),
    quietStart: hhmm.optional(),
    quietEnd: hhmm.optional(),
    digest: z.enum(["off", "daily", "weekly"]).optional(),
    version: z.number().int().min(1).optional(),
  }).strict(),
  messaging: z.object({
    directMessages: audience.optional(),
    recruiterMessages: audience.optional(),
    groupInvitations: audience.optional(),
    messageRequests: z.boolean().optional(),
    presenceVisibility: audience.optional(),
    readReceipts: z.boolean().optional(),
    typingIndicators: z.boolean().optional(),
    messageNotifications: z.boolean().optional(),
  }).strict(),
  learning: z.object({
    dailyGoalMinutes: z.number().int().min(5).max(480).optional(),
    weeklyGoalHours: z.number().int().min(1).max(60).optional(),
    difficulty: z.enum(["adaptive", "beginner", "intermediate", "advanced"]).optional(),
    focusPathSlug: z.string().trim().max(80).nullable().optional(),
    interests: cleanList(12, 40).optional(),
    remindersEnabled: z.boolean().optional(),
    reminderTime: hhmm.optional(),
    streakProtection: z.boolean().optional(),
    version: z.number().int().min(1).optional(),
  }).strict(),
  developer: z.object({
    editorTheme: z.enum(["system", "light", "dark"]).optional(),
    fontSize: z.number().int().min(10).max(24).optional(),
    tabSize: z.union([z.literal(2), z.literal(4), z.literal(8)]).optional(),
    wordWrap: z.boolean().optional(),
    minimap: z.boolean().optional(),
    lineNumbers: z.boolean().optional(),
    defaultLanguage: z.enum(["javascript", "typescript", "python", "java", "cpp"]).optional(),
    keyboardMode: z.enum(["standard", "vim"]).optional(),
    version: z.number().int().min(1).optional(),
  }).strict(),
  career: z.object({
    openToOpportunities: z.boolean().optional(),
    desiredRoles: cleanList(10, 80).optional(),
    workModes: z.array(z.enum(["Remote", "Hybrid", "On-site"])).max(3)
      .transform((v) => [...new Set(v)]).optional(),
    locations: cleanList(10, 80).optional(),
    salaryMin: z.number().int().min(0).max(100_000_000).nullable().optional(),
    salaryMax: z.number().int().min(0).max(100_000_000).nullable().optional(),
    currency: z.enum(["INR", "USD", "EUR", "GBP"]).optional(),
    salaryVisible: z.boolean().optional(),
    jobAlertsEnabled: z.boolean().optional(),
    recruiterDiscoverable: z.boolean().optional(),
    version: z.number().int().min(1).optional(),
  }).strict(),
} as const;

export type SettingsCategory = keyof typeof categorySchemas;

function assertVersion(current: number, expected?: number): void {
  if (expected !== undefined && expected !== current) {
    throw new ConflictError(
      "VERSION_CONFLICT",
      "These settings changed on another device. Reload and retry.",
      { currentVersion: current },
    );
  }
}

router.patch(
  "/api/v1/me/settings/:category",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    assertRegistered(req);
    const category = String(req.params.category) as SettingsCategory;
    const schema = categorySchemas[category];
    if (!schema) {
      throw new ValidationError("UNKNOWN_CATEGORY", `Unknown settings category: ${category}`);
    }
    const body = parse(schema as z.ZodType<Record<string, unknown>>, req.body);
    const userId = req.user!.id;
    const settings = await ensureSettings(userId);
    const { version, ...fields } = body as { version?: number } & Record<string, unknown>;
    if (Object.keys(fields).length === 0) {
      throw new ValidationError("EMPTY_PATCH", "No settings fields supplied.");
    }

    await db.$transaction(async (tx) => {
      switch (category) {
        case "general": {
          const { profile } = await ensureProfileAndPortfolio(userId, req.user!.name);
          assertVersion(profile.version, version);
          if (fields.name !== undefined) {
            await tx.user.update({ where: { id: userId }, data: { name: fields.name as string } });
          }
          const data: Record<string, unknown> = { version: { increment: 1 } };
          if (fields.displayName !== undefined) data.displayName = fields.displayName;
          else if (fields.name !== undefined) data.displayName = fields.name;
          if (fields.headline !== undefined) data.headline = fields.headline;
          if (fields.bio !== undefined) data.summary = fields.bio;
          if (fields.location !== undefined) data.location = fields.location;
          await tx.userProfile.update({ where: { userId }, data });
          break;
        }
        case "appearance":
        case "localization":
        case "accessibility": {
          assertVersion(settings.preference.version, version);
          if (fields.timezone !== undefined) assertTimezone(fields.timezone as string);
          await tx.userPreference.update({
            where: { userId },
            data: { ...fields, version: { increment: 1 } },
          });
          break;
        }
        case "privacy": {
          assertVersion(settings.privacy.version, version);
          const { profileVisibility, portfolioVisibility, showContactEmail, allowContact, ...rest } = fields;
          await ensureProfileAndPortfolio(userId, req.user!.name);
          if (profileVisibility !== undefined || showContactEmail !== undefined || allowContact !== undefined) {
            await tx.userProfile.update({
              where: { userId },
              data: {
                ...(profileVisibility !== undefined ? { visibility: profileVisibility as string } : {}),
                ...(showContactEmail !== undefined ? { showContactEmail: showContactEmail as boolean } : {}),
                ...(allowContact !== undefined ? { allowContact: allowContact as boolean } : {}),
                version: { increment: 1 },
              },
            });
          }
          if (portfolioVisibility !== undefined) {
            await tx.portfolio.update({
              where: { userId },
              data: { visibility: portfolioVisibility as string, version: { increment: 1 } },
            });
          }
          if (Object.keys(rest).length) {
            await tx.privacyPreference.update({
              where: { userId },
              data: { ...rest, version: { increment: 1 } },
            });
          }
          break;
        }
        case "notifications": {
          const matrix = (fields.matrix ?? {}) as Record<string, Record<string, boolean>>;
          for (const [cat, channels] of Object.entries(matrix)) {
            const next = { ...channels };
            if (ESSENTIAL_CATEGORIES.has(cat)) {
              // Essential security notices cannot be disabled in-app/email.
              if (next.inApp === false || next.email === false) {
                throw new ValidationError(
                  "ESSENTIAL_CATEGORY",
                  "Security notifications are essential and cannot be turned off.",
                );
              }
            }
            await tx.notificationPreference.upsert({
              where: { userId_category: { userId, category: cat } },
              update: next,
              create: { userId, category: cat, ...next },
            });
          }
          break;
        }
        case "notification-schedule": {
          assertVersion(settings.schedule.version, version);
          const start = (fields.quietStart as string) ?? settings.schedule.quietStart;
          const end = (fields.quietEnd as string) ?? settings.schedule.quietEnd;
          if (start === end) {
            throw new ValidationError("INVALID_QUIET_HOURS", "Quiet hours start and end must differ.");
          }
          await tx.notificationSchedule.update({
            where: { userId },
            data: { ...fields, version: { increment: 1 } },
          });
          break;
        }
        case "messaging": {
          // B07 owns the row + audit; settings is a second surface on it.
          await patchMyPreferences(actorOf(req), fields as never);
          break;
        }
        case "learning": {
          assertVersion(settings.learning.version, version);
          await tx.learningPreference.update({
            where: { userId },
            data: { ...fields, version: { increment: 1 } },
          });
          break;
        }
        case "developer": {
          assertVersion(settings.developer.version, version);
          await tx.developerPreference.update({
            where: { userId },
            data: { ...fields, version: { increment: 1 } },
          });
          break;
        }
        case "career": {
          assertVersion(settings.career.version, version);
          const { recruiterDiscoverable, ...rest } = fields;
          const salaryMin = (rest.salaryMin as number | null | undefined) ?? settings.career.salaryMin;
          const salaryMax = (rest.salaryMax as number | null | undefined) ?? settings.career.salaryMax;
          if (salaryMin !== null && salaryMax !== null && salaryMax < salaryMin) {
            throw new ValidationError("INVALID_SALARY_RANGE", "Maximum salary must be at least the minimum.");
          }
          await tx.careerPreference.update({
            where: { userId },
            data: { ...rest, version: { increment: 1 } },
          });
          if (recruiterDiscoverable !== undefined) {
            await tx.privacyPreference.update({
              where: { userId },
              data: { recruiterDiscoverable: recruiterDiscoverable as boolean, version: { increment: 1 } },
            });
          }
          if (rest.openToOpportunities !== undefined) {
            await ensureProfileAndPortfolio(userId, req.user!.name);
            await tx.userProfile.update({
              where: { userId },
              data: {
                availability: rest.openToOpportunities ? "Open to Opportunities" : "Not Looking",
                version: { increment: 1 },
              },
            });
          }
          break;
        }
      }
      await recordSecurityEvent(userId, "settings_changed", {
        ip: req.ip,
        userAgent: req.headers["user-agent"],
        metadata: { category },
        tx,
      });
    });

    res.json({ item: await settingsBootstrap(req) });
  }),
);

// ---------- Blocked users (B07 rows, settings surface) ----------

router.get(
  "/api/v1/me/settings/blocked",
  requireAuth,
  asyncHandler(async (req, res) => {
    assertRegistered(req);
    const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
    const { items } = await listBlocks(actorOf(req));
    const filtered = q
      ? items.filter(
          (i) =>
            i.user.name.toLowerCase().includes(q) ||
            (i.user.handle ?? "").toLowerCase().includes(q),
        )
      : items;
    res.json({ items: filtered });
  }),
);

router.post(
  "/api/v1/me/settings/blocked",
  requireAuth,
  messagingSafetyRateLimit,
  asyncHandler(async (req, res) => {
    assertRegistered(req);
    const body = parse(
      z.object({ userId: z.string().min(1).max(128), reason: z.string().max(300).optional() }).strict(),
      req.body,
    );
    res.status(201).json(await blockUser(actorOf(req), body.userId, body.reason));
  }),
);

router.delete(
  "/api/v1/me/settings/blocked/:userId",
  requireAuth,
  messagingSafetyRateLimit,
  asyncHandler(async (req, res) => {
    assertRegistered(req);
    // Unblock never restores conversations/invitations (B07 semantics).
    res.json(await unblockUser(actorOf(req), String(req.params.userId)));
  }),
);

// ---------- Organizations & invitations (B05/B06 rows, read surface) ----------

router.get(
  "/api/v1/me/settings/organizations",
  requireAuth,
  asyncHandler(async (req, res) => {
    assertRegistered(req);
    const userId = req.user!.id;
    const [memberships, invitations] = await Promise.all([
      db.organizationMember.findMany({
        where: { userId, status: "active" },
        include: {
          organization: {
            select: { id: true, name: true, slug: true, status: true, _count: { select: { members: true } } },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      db.organizationInvitation.findMany({
        where: {
          normalizedEmail: req.user!.email.toLowerCase(),
          status: "pending",
          expiresAt: { gt: new Date() },
        },
        include: {
          organization: { select: { id: true, name: true } },
          invitedBy: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);
    res.json({
      memberships: memberships.map((m) => ({
        organizationId: m.organization.id,
        name: m.organization.name,
        slug: m.organization.slug,
        role: m.role,
        members: m.organization._count.members,
        status: m.organization.status,
      })),
      // Invitation tokens are never exposed; accept/decline use the
      // emailed token through the B06 endpoints.
      invitations: invitations.map((i) => ({
        id: i.id,
        organization: i.organization.name,
        invitedBy: i.invitedBy?.name ?? null,
        role: i.role,
        expiresAt: i.expiresAt.toISOString(),
      })),
    });
  }),
);


router.post(
  "/api/v1/me/settings/organizations/:id/leave",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    assertRegistered(req);
    const organizationId = String(req.params.id);
    const membership = await db.organizationMember.findUnique({
      where: {
        organizationId_userId: { organizationId, userId: req.user!.id },
      },
    });
    if (!membership || membership.status !== "active") {
      throw new ValidationError("NOT_A_MEMBER", "You are not an active member of that organization.");
    }
    if (membership.role === "owner") {
      const owners = await db.organizationMember.count({
        where: { organizationId, role: "owner", status: "active" },
      });
      if (owners <= 1) {
        throw new ConflictError(
          "LAST_OWNER",
          "Transfer ownership before leaving — you are the only owner.",
        );
      }
    }
    await db.$transaction(async (tx) => {
      await tx.organizationMember.update({
        where: { id: membership.id },
        data: { status: "removed" },
      });
      await tx.hiringTeamMember.updateMany({
        where: { organizationId, userId: req.user!.id },
        data: { status: "removed" },
      });
    });
    res.json({ ok: true });
  }),
);
