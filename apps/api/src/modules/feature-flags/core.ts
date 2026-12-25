// B10 feature flags: registry keys only, typed audience, deterministic
// rollout bucketing, backend evaluation (frontend hiding is not a gate).
// Enabling a flag never makes an unfinished feature "ready" — flags for
// B11–B17 areas default off and their backends remain unavailable.
import { createHash } from "node:crypto";
import { db } from "../../lib/db.js";

export interface FlagDef {
  key: string;
  name: string;
  description: string;
  defaultEnabled: boolean;
  area: string;
}

export const FLAG_DEFS: FlagDef[] = [
  { key: "community_threads", name: "Community threads", description: "Community discussions (B11). Backend not built; flag alone does not enable it.", defaultEnabled: false, area: "community" },
  { key: "research_workspace", name: "Research workspace", description: "Research features (future phase).", defaultEnabled: false, area: "research" },
  { key: "institutions", name: "Institutions", description: "Institution workspaces (B14).", defaultEnabled: false, area: "institutions" },
  { key: "career_tools", name: "Career tools", description: "Extended career tooling.", defaultEnabled: false, area: "career" },
  { key: "mock_interviews", name: "Mock interviews", description: "Interview practice (B15).", defaultEnabled: false, area: "interview" },
  { key: "ai_tutor", name: "AI tutor", description: "AI assistance (B17). No provider configured; enabling does not create one.", defaultEnabled: false, area: "ai" },
  { key: "recruitment_pipeline_board", name: "Recruitment pipeline board", description: "ATS pipeline board (B06, built).", defaultEnabled: true, area: "recruitment" },
  { key: "messaging", name: "Messaging", description: "Inbox and realtime messaging (B07, built).", defaultEnabled: true, area: "messaging" },
  { key: "registration", name: "Registration", description: "New account registration (also governed by platform config).", defaultEnabled: true, area: "registration" },
  { key: "evidence_public_links", name: "Public evidence links", description: "Shareable evidence verification pages (B03/B04, built).", defaultEnabled: true, area: "evidence" },
  { key: "curriculum_studio", name: "Curriculum studio", description: "LCMS authoring (B09, built).", defaultEnabled: true, area: "curriculum" },
  { key: "moderation_console", name: "Moderation console", description: "P30/P31 admin console (B10).", defaultEnabled: true, area: "operations" },
];
export const FLAG_BY_KEY = new Map(FLAG_DEFS.map((d) => [d.key, d]));

export interface FlagAudience {
  roles?: string[];
  organizationIds?: string[];
  userIds?: string[];
}

/** Deterministic bucket 0–99 for (flag, subject); stable across restarts. */
export function rolloutBucket(flagKey: string, subjectId: string): number {
  const hash = createHash("sha256").update(`${flagKey}:${subjectId}`).digest();
  return hash[0] % 100;
}

export function evaluateFlag(
  flag: { key: string; enabled: boolean; rolloutPercent: number; audience: unknown },
  subject: { userId?: string | null; roles?: string[]; organizationIds?: string[] },
): boolean {
  if (!flag.enabled) return false;
  const audience = (flag.audience ?? {}) as FlagAudience;
  if (audience.userIds?.length && subject.userId && audience.userIds.includes(subject.userId)) return true;
  if (audience.roles?.length && subject.roles?.some((r) => audience.roles!.includes(r))) return true;
  if (
    audience.organizationIds?.length &&
    subject.organizationIds?.some((o) => audience.organizationIds!.includes(o))
  ) return true;
  if (flag.rolloutPercent >= 100) return true;
  if (flag.rolloutPercent <= 0) return false;
  if (!subject.userId) return false;
  return rolloutBucket(flag.key, subject.userId) < flag.rolloutPercent;
}

let cache: { flags: Map<string, { key: string; enabled: boolean; rolloutPercent: number; audience: unknown }>; at: number } | null = null;
export function invalidateFlagCache(): void {
  cache = null;
}

export async function isFlagEnabled(
  key: string,
  subject: { userId?: string | null; roles?: string[]; organizationIds?: string[] } = {},
): Promise<boolean> {
  if (!cache || Date.now() - cache.at >= 10_000) {
    const flags = new Map<string, { key: string; enabled: boolean; rolloutPercent: number; audience: unknown }>();
    for (const def of FLAG_DEFS) {
      flags.set(def.key, { key: def.key, enabled: def.defaultEnabled, rolloutPercent: def.defaultEnabled ? 100 : 0, audience: {} });
    }
    try {
      const rows = await db.featureFlag.findMany();
      for (const row of rows) {
        if (FLAG_BY_KEY.has(row.key)) {
          flags.set(row.key, { key: row.key, enabled: row.enabled, rolloutPercent: row.rolloutPercent, audience: row.audience });
        }
      }
    } catch {
      // Defaults only when DB is unavailable.
    }
    cache = { flags, at: Date.now() };
  }
  const flag = cache.flags.get(key);
  if (!flag) return false;
  return evaluateFlag(flag, subject);
}
