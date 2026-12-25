// B10 typed platform configuration. Only registry keys are writable;
// secrets (DB/JWT/OAuth/env) are NEVER stored here or exposed in any UI.
// Sensitive keys need admin.config.write + MFA + recent auth; limited keys
// may be changed by PLATFORM_ADMIN (matrix Config=Limited). Defaults apply
// when no row exists; every change is versioned, historied and audited.
import { z } from "zod";
import { db } from "../../lib/db.js";
import { ValidationError } from "../../shared/errors.js";

export interface ConfigDef {
  key: string;
  label: string;
  schema: z.ZodType;
  defaultValue: unknown;
  sensitive: boolean;
  public: boolean;
  description: string;
}

const bool = z.boolean();
export const CONFIG_DEFS: ConfigDef[] = [
  { key: "platform.siteName", label: "Site name", schema: z.string().min(1).max(80), defaultValue: "APTIVERSE", sensitive: false, public: true, description: "Display name." },
  { key: "platform.supportEmail", label: "Support email", schema: z.string().email().max(200), defaultValue: "support@aptiverse.example", sensitive: false, public: true, description: "Public support contact." },
  { key: "registration.open", label: "Registrations open", schema: bool, defaultValue: true, sensitive: true, public: true, description: "When off, email sign-up is refused (existing users unaffected)." },
  { key: "registration.guestMode", label: "Guest mode", schema: bool, defaultValue: true, sensitive: true, public: true, description: "Anonymous guest sessions (Better Auth anonymous plugin)." },
  { key: "registration.requireEmailVerification", label: "Require email verification", schema: bool, defaultValue: false, sensitive: true, public: false, description: "Policy flag for verification prompts; Better Auth flow unchanged." },
  { key: "platform.languages", label: "Enabled languages", schema: z.array(z.string().min(2).max(10)).min(1).max(20), defaultValue: ["en"], sensitive: false, public: true, description: "UI language allowlist (render-only localization)." },
  { key: "platform.defaultPageSize", label: "Default page size", schema: z.number().int().min(5).max(100), defaultValue: 25, sensitive: false, public: true, description: "Default list pagination size." },
  { key: "resources.reviewRequired", label: "Resource review required", schema: bool, defaultValue: true, sensitive: false, public: false, description: "Submitted resources need review before listing." },
  { key: "curriculum.lessonReviewRequired", label: "Lesson review required", schema: bool, defaultValue: true, sensitive: false, public: false, description: "B09 editorial review gate policy." },
  { key: "reviews.slaHours", label: "Review SLA (hours)", schema: z.number().int().min(1).max(720), defaultValue: 48, sensitive: false, public: false, description: "Review turnaround target." },
  { key: "contribution.maxActiveClaims", label: "Max active claims", schema: z.number().int().min(1).max(20), defaultValue: 1, sensitive: false, public: false, description: "Simultaneous task claims per contributor." },
  { key: "hiring.employerVerificationRequired", label: "Employer verification required", schema: bool, defaultValue: true, sensitive: false, public: false, description: "Organizations must be verified to publish jobs." },
  { key: "hiring.jobPostingApproval", label: "Job posting approval", schema: bool, defaultValue: false, sensitive: false, public: false, description: "Jobs need platform approval before publishing." },
  { key: "moderation.reportEscalationThreshold", label: "Report escalation threshold", schema: z.number().int().min(2).max(1000), defaultValue: 5, sensitive: false, public: false, description: "Reports on one target that raise case priority. NEVER auto-enforces." },
  { key: "notifications.announcementsEnabled", label: "Announcements enabled", schema: bool, defaultValue: true, sensitive: false, public: true, description: "Platform announcements delivery." },
  { key: "uploads.maxBytes", label: "Upload max bytes", schema: z.number().int().min(10_000).max(25_000_000), defaultValue: 2_000_000, sensitive: true, public: false, description: "Media upload cap (also bounded by MEDIA_MAX_BYTES env)." },
  { key: "security.requireMfaForAdmins", label: "Require MFA for admins", schema: bool, defaultValue: true, sensitive: true, public: false, description: "High-risk admin actions require TOTP enrolment." },
  { key: "security.sessionTimeoutHours", label: "Session timeout (hours)", schema: z.number().int().min(1).max(720), defaultValue: 168, sensitive: true, public: false, description: "Policy record; Better Auth session lifetime is env/code-owned." },
  { key: "maintenance.enabled", label: "Maintenance mode", schema: bool, defaultValue: false, sensitive: true, public: true, description: "Blocks non-admin writes with 503; admin + auth + health stay up for recovery." },
  { key: "maintenance.message", label: "Maintenance message", schema: z.string().max(500), defaultValue: "Scheduled maintenance — back shortly.", sensitive: false, public: true, description: "Shown while maintenance mode is on." },
  { key: "platform.metadata", label: "Platform metadata", schema: z.record(z.string().max(80), z.string().max(500)), defaultValue: {}, sensitive: false, public: true, description: "Non-secret public metadata pairs." },
];

export const CONFIG_BY_KEY = new Map(CONFIG_DEFS.map((d) => [d.key, d]));

let cache: { values: Map<string, unknown>; at: number } | null = null;
export function invalidateConfigCache(): void {
  cache = null;
}

export async function configValues(): Promise<Map<string, unknown>> {
  if (cache && Date.now() - cache.at < 10_000) return cache.values;
  const values = new Map<string, unknown>(CONFIG_DEFS.map((d) => [d.key, d.defaultValue]));
  try {
    const rows = await db.platformSetting.findMany();
    for (const row of rows) {
      const def = CONFIG_BY_KEY.get(row.key);
      if (!def) continue;
      const parsed = def.schema.safeParse(row.value);
      if (parsed.success) values.set(row.key, parsed.data);
    }
  } catch {
    // DB unavailable: defaults only (health endpoint reports the outage).
  }
  cache = { values, at: Date.now() };
  return values;
}

export async function configValue<T>(key: string): Promise<T> {
  const values = await configValues();
  return values.get(key) as T;
}

export function validateConfigValue(key: string, value: unknown): unknown {
  const def = CONFIG_BY_KEY.get(key);
  if (!def) {
    throw new ValidationError(
      "UNKNOWN_CONFIG_KEY",
      `Unknown or non-writable configuration key: ${key}. Secrets and environment values are never configurable here.`,
    );
  }
  const parsed = def.schema.safeParse(value);
  if (!parsed.success) {
    throw new ValidationError("INVALID_CONFIG_VALUE", `Invalid value for ${key}.`, {
      issues: parsed.error.issues.map((i) => i.message),
    });
  }
  return parsed.data;
}
