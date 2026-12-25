import { db } from "../../lib/db.js";
import { ValidationError } from "../../shared/errors.js";

// B08 settings core: the typed registry (one owner per setting), defaults,
// idempotent ensure/backfill, safe DTOs, security-event recording and the
// notification-category policy. Domain ownership:
//   Password/MFA/OAuth/Sessions = Better Auth (lib/auth.ts)
//   Profile/Portfolio/handle    = B04 (UserProfile/Portfolio)
//   Goals/progress              = B01 (LearningGoal/LearningActivity)
//   Career jobs/applications    = B05/B06; discoverability = B04-B06 rows
//   Messaging/blocked           = B07 (MessagingPreference/UserBlock)
//   Appearance/localization/developer/export/lifecycle = B08 (here)

export const NOTIFICATION_CATEGORIES = [
  "learning",
  "reviews",
  "career",
  "messages",
  "community",
  "product",
  "security",
] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

/** Stored defaults. EMAIL/PUSH delivery needs a configured provider. */
export const NOTIFICATION_DEFAULTS: Record<
  NotificationCategory,
  { inApp: boolean; email: boolean; push: boolean }
> = {
  learning: { inApp: true, email: false, push: false },
  reviews: { inApp: true, email: true, push: false },
  career: { inApp: true, email: true, push: false },
  messages: { inApp: true, email: false, push: false },
  community: { inApp: true, email: false, push: false },
  product: { inApp: true, email: false, push: false },
  // Essential security notices: in-app/email cannot be switched off.
  security: { inApp: true, email: true, push: false },
};
export const ESSENTIAL_CATEGORIES: ReadonlySet<string> = new Set(["security"]);

/** Map a stored Notification.type to its preference category. */
export function categoryForNotificationType(type: string): NotificationCategory {
  if (type.startsWith("review") || type.startsWith("evidence") || type.startsWith("feedback"))
    return "reviews";
  if (
    type.startsWith("application") ||
    type.startsWith("job") ||
    type.startsWith("interview") ||
    type.startsWith("offer") ||
    type.startsWith("recruitment")
  )
    return "career";
  if (type.startsWith("message") || type.startsWith("conversation")) return "messages";
  if (type.startsWith("security") || type.startsWith("account")) return "security";
  if (type.startsWith("community") || type.startsWith("thread") || type.startsWith("mention"))
    return "community";
  if (type.startsWith("learning") || type.startsWith("goal") || type.startsWith("streak"))
    return "learning";
  return "product";
}

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];
export type DbLike = typeof db | Tx;

/**
 * In-app notification gate (B08): essential categories always deliver;
 * otherwise the stored category preference decides. Missing row = default.
 * Used by the B05/B03 notify helpers so preferences are enforced at
 * creation, not hidden in the UI.
 */
export async function shouldNotifyInApp(
  tx: DbLike,
  userId: string,
  type: string,
): Promise<boolean> {
  const category = categoryForNotificationType(type);
  if (ESSENTIAL_CATEGORIES.has(category)) return true;
  const row = await tx.notificationPreference.findUnique({
    where: { userId_category: { userId, category } },
    select: { inApp: true },
  });
  return row ? row.inApp : NOTIFICATION_DEFAULTS[category].inApp;
}

// ---------- Defaults / ensure (idempotent, never overwrites) ----------

export async function ensureSettings(userId: string, tx: DbLike = db) {
  const [preference, privacy, schedule, developer, learning, career, lifecycle] =
    await Promise.all([
      tx.userPreference.upsert({ where: { userId }, update: {}, create: { userId } }),
      tx.privacyPreference.upsert({ where: { userId }, update: {}, create: { userId } }),
      tx.notificationSchedule.upsert({ where: { userId }, update: {}, create: { userId } }),
      tx.developerPreference.upsert({ where: { userId }, update: {}, create: { userId } }),
      tx.learningPreference.upsert({ where: { userId }, update: {}, create: { userId } }),
      tx.careerPreference.upsert({ where: { userId }, update: {}, create: { userId } }),
      tx.accountLifecycle.upsert({ where: { userId }, update: {}, create: { userId } }),
    ]);
  await tx.notificationPreference.createMany({
    data: NOTIFICATION_CATEGORIES.map((category) => ({
      userId,
      category,
      ...NOTIFICATION_DEFAULTS[category],
    })),
    skipDuplicates: true,
  });
  const notifications = await tx.notificationPreference.findMany({
    where: { userId },
    orderBy: { category: "asc" },
  });
  return { preference, privacy, schedule, developer, learning, career, lifecycle, notifications };
}

// ---------- Validation helpers ----------

export function assertTimezone(tz: string): string {
  // IANA names only: Area/City (aliases like Asia/Kolkata resolve via
  // Intl) or UTC. Legacy abbreviations ("IST") and invented zones fail.
  if (tz !== "UTC" && !/^[A-Za-z_]+\/[A-Za-z_+-]+(\/[A-Za-z_+-]+)?$/.test(tz)) {
    throw new ValidationError("INVALID_TIMEZONE", `Unknown timezone: ${tz}`);
  }
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
  } catch {
    throw new ValidationError("INVALID_TIMEZONE", `Unknown timezone: ${tz}`);
  }
  return tz;
}

export const SUPPORTED_LANGUAGES = ["en"] as const;

export function isQuietNow(
  schedule: { quietEnabled: boolean; quietStart: string; quietEnd: string },
  timezone: string,
  at: Date = new Date(),
): boolean {
  if (!schedule.quietEnabled) return false;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(at);
  const hh = parts.find((p) => p.type === "hour")?.value ?? "00";
  const mm = parts.find((p) => p.type === "minute")?.value ?? "00";
  const now = `${hh === "24" ? "00" : hh}:${mm}`;
  const { quietStart: start, quietEnd: end } = schedule;
  // Overnight windows (22:00-07:00) wrap past midnight; DST is handled by
  // Intl wall-clock conversion above.
  return start < end ? now >= start && now < end : now >= start || now < end;
}

// ---------- Safe presentation helpers ----------

export function maskIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  // IPv4-mapped IPv6 (::ffff:127.0.0.1) masks like IPv4.
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) ip = mapped[1];
  if (ip.includes(".")) {
    const parts = ip.split(".");
    return parts.length === 4 ? `${parts[0]}.${parts[1]}.••.••` : null;
  }
  if (ip.includes(":")) {
    const parts = ip.split(":").filter(Boolean);
    return parts.length ? `${parts[0]}:••` : null;
  }
  return null;
}

/** Approximate device/browser from UA. Never fabricated: unknown stays null. */
export function describeUserAgent(ua: string | null | undefined): {
  device: string | null;
  browser: string | null;
} {
  if (!ua) return { device: null, browser: null };
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : null;
  const device = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua)
      ? "iPad"
      : /Android/.test(ua)
        ? "Android device"
        : /Windows/.test(ua)
          ? "Windows computer"
          : /Macintosh|Mac OS/.test(ua)
            ? "Mac"
            : /Linux/.test(ua)
              ? "Linux computer"
              : null;
  return { device, browser };
}

// ---------- Security events (append-only, safe metadata only) ----------

export const SECURITY_EVENT_TYPES = [
  "login",
  "password_changed",
  "password_reset_requested",
  "email_change_requested",
  "email_verified",
  "two_factor_enabled",
  "two_factor_disabled",
  "recovery_codes_generated",
  "session_revoked",
  "sessions_revoked_others",
  "oauth_connected",
  "oauth_disconnected",
  "data_export_requested",
  "data_export_downloaded",
  "account_deactivated",
  "account_reactivated",
  "deletion_requested",
  "deletion_cancelled",
  "settings_changed",
] as const;
export type SecurityEventType = (typeof SECURITY_EVENT_TYPES)[number];

const SAFE_METADATA_KEYS = new Set([
  "provider",
  "via",
  "category",
  "count",
  "format",
  "sections",
]);

export async function recordSecurityEvent(
  userId: string,
  type: SecurityEventType,
  opts: {
    ip?: string;
    userAgent?: string;
    metadata?: Record<string, unknown>;
    tx?: DbLike;
  } = {},
): Promise<void> {
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(opts.metadata ?? {})) {
    if (SAFE_METADATA_KEYS.has(k)) metadata[k] = v;
  }
  const client = opts.tx ?? db;
  await client.securityEvent.create({
    data: {
      userId,
      type,
      ipMasked: maskIp(opts.ip),
      userAgent: opts.userAgent ? opts.userAgent.slice(0, 200) : null,
      metadata: Object.keys(metadata).length ? (metadata as never) : undefined,
    },
  });
}

// ---------- Registry (docs + API share this source of truth) ----------

export interface SettingDef {
  key: string;
  category: string;
  owner: string;
  persistence: string;
  defaultValue: string;
  scope: "account" | "device" | "security" | "ui";
}

export const SETTINGS_REGISTRY: SettingDef[] = [
  { key: "general.name", category: "general", owner: "BetterAuth+B04", persistence: "User.name/UserProfile.displayName", defaultValue: "account name", scope: "account" },
  { key: "general.username", category: "general", owner: "B04", persistence: "UserProfile.handle", defaultValue: "none", scope: "account" },
  { key: "general.email", category: "general", owner: "BetterAuth", persistence: "User.email", defaultValue: "account email", scope: "security" },
  { key: "appearance.theme", category: "appearance", owner: "B08", persistence: "UserPreference.theme", defaultValue: "SYSTEM", scope: "account" },
  { key: "appearance.density", category: "appearance", owner: "B08", persistence: "UserPreference.density", defaultValue: "comfortable", scope: "account" },
  { key: "appearance.sidebar", category: "appearance", owner: "B08", persistence: "UserPreference.sidebar", defaultValue: "remember", scope: "account" },
  { key: "appearance.reduceMotion", category: "appearance", owner: "B08", persistence: "UserPreference.reduceMotion", defaultValue: "false", scope: "account" },
  { key: "localization.language", category: "localization", owner: "B08", persistence: "UserPreference.language", defaultValue: "en", scope: "account" },
  { key: "localization.timezone", category: "localization", owner: "B08", persistence: "UserPreference.timezone", defaultValue: "Asia/Kolkata", scope: "account" },
  { key: "localization.dateFormat", category: "localization", owner: "B08", persistence: "UserPreference.dateFormat", defaultValue: "DD MMM YYYY", scope: "account" },
  { key: "localization.timeFormat", category: "localization", owner: "B08", persistence: "UserPreference.timeFormat", defaultValue: "12h", scope: "account" },
  { key: "localization.weekStartsOn", category: "localization", owner: "B08", persistence: "UserPreference.weekStartsOn", defaultValue: "monday", scope: "account" },
  { key: "accessibility.fontScale", category: "accessibility", owner: "B08", persistence: "UserPreference.fontScale", defaultValue: "100", scope: "account" },
  { key: "accessibility.highContrast", category: "accessibility", owner: "B08", persistence: "UserPreference.highContrast", defaultValue: "false", scope: "account" },
  { key: "accessibility.focusHighlight", category: "accessibility", owner: "B08", persistence: "UserPreference.focusHighlight", defaultValue: "true", scope: "account" },
  { key: "auth.password", category: "auth", owner: "BetterAuth", persistence: "Account.password (hash)", defaultValue: "none", scope: "security" },
  { key: "auth.twoFactor", category: "security", owner: "BetterAuth", persistence: "TwoFactor/User.twoFactorEnabled", defaultValue: "disabled", scope: "security" },
  { key: "sessions.active", category: "sessions", owner: "BetterAuth", persistence: "Session", defaultValue: "current only", scope: "security" },
  { key: "connected.google", category: "connected", owner: "BetterAuth", persistence: "Account(providerId=google)", defaultValue: "not connected", scope: "security" },
  { key: "connected.github", category: "connected", owner: "BetterAuth", persistence: "Account(providerId=github)", defaultValue: "not connected", scope: "security" },
  { key: "privacy.profileVisibility", category: "privacy", owner: "B04", persistence: "UserProfile.visibility", defaultValue: "private", scope: "account" },
  { key: "privacy.portfolioVisibility", category: "privacy", owner: "B04", persistence: "Portfolio.visibility", defaultValue: "private", scope: "account" },
  { key: "privacy.activityVisibility", category: "privacy", owner: "B08", persistence: "PrivacyPreference.activityVisibility", defaultValue: "private", scope: "account" },
  { key: "privacy.learningVisibility", category: "privacy", owner: "B08", persistence: "PrivacyPreference.learningVisibility", defaultValue: "private", scope: "account" },
  { key: "privacy.locationVisible", category: "privacy", owner: "B08", persistence: "PrivacyPreference.locationVisible", defaultValue: "false", scope: "account" },
  { key: "privacy.searchDiscoverable", category: "privacy", owner: "B08", persistence: "PrivacyPreference.searchDiscoverable", defaultValue: "true", scope: "account" },
  { key: "privacy.recruiterDiscoverable", category: "privacy", owner: "B08/B06", persistence: "PrivacyPreference.recruiterDiscoverable", defaultValue: "false", scope: "account" },
  { key: "privacy.evidenceDefault", category: "privacy", owner: "B08/B03", persistence: "PrivacyPreference.evidenceDefaultVisibility", defaultValue: "private", scope: "account" },
  { key: "notifications.matrix", category: "notifications", owner: "B08", persistence: "NotificationPreference", defaultValue: "see NOTIFICATION_DEFAULTS", scope: "account" },
  { key: "notifications.quietHours", category: "notifications", owner: "B08", persistence: "NotificationSchedule", defaultValue: "off 22:00-07:00", scope: "account" },
  { key: "notifications.digest", category: "notifications", owner: "B08", persistence: "NotificationSchedule.digest", defaultValue: "off", scope: "account" },
  { key: "messaging.preferences", category: "messaging", owner: "B07", persistence: "MessagingPreference", defaultValue: "connections", scope: "account" },
  { key: "messaging.blocked", category: "messaging", owner: "B07", persistence: "UserBlock", defaultValue: "none", scope: "account" },
  { key: "learning.preferences", category: "learning", owner: "B08/B01", persistence: "LearningPreference", defaultValue: "60min/day adaptive", scope: "account" },
  { key: "developer.editor", category: "developer", owner: "B08", persistence: "DeveloperPreference", defaultValue: "14px tab2 wrap", scope: "account" },
  { key: "career.preferences", category: "career", owner: "B08/B05", persistence: "CareerPreference", defaultValue: "not open, salary private", scope: "account" },
  { key: "data.export", category: "data", owner: "B08", persistence: "DataExportRequest", defaultValue: "none", scope: "security" },
  { key: "lifecycle.state", category: "lifecycle", owner: "B08", persistence: "AccountLifecycle", defaultValue: "active", scope: "security" },
];
