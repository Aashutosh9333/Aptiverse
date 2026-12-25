"use client";
import { create } from "zustand";
import { ApiError } from "@/lib/api";
import { adminApi } from "../services/admin.api";
import type {
  AdminActor, AdminRole, PermissionMatrix, RoleAssignment,
} from "../types/admin.types";
import type { AuditEntry, SecurityEvent } from "../types/audit.types";
import type {
  AdminViewId, Announcement, Appeal, BackgroundJob, ContentItem, Employer,
  EvidenceRow, FeatureFlag, FeatureFlagVersion, JobListingRow, ModerationCase,
  Organization, PlatformMetric, PlatformSettingsState, ReviewerWorkload,
  SubmissionRow, SupportTicket, AdminUser,
} from "../types/operations.types";
import type { Capability, PermissionLevel } from "../types/permissions.types";
import type { Incident, ServiceHealth } from "../types/systemHealth.types";

// B10: server-hydrated store. Bootstrap is permission-filtered; mutations
// call the API then refetch (no optimistic enforcement/permissions).
// Private admin data is never persisted (no localStorage) and is cleared
// on gate failure/logout.

export interface SensitiveRequest {
  title: string;
  description: string;
  actionLabel: string;
  danger?: boolean;
  requireRecentAuth?: boolean;
  onConfirm: (reason: string) => void | Promise<unknown>;
}

export type GateState = "loading" | "ready" | "unauthorized" | "forbidden" | "error";

const SETTINGS_MAP: Record<keyof PlatformSettingsState, string> = {
  siteName: "platform.siteName",
  supportEmail: "platform.supportEmail",
  registrationsOpen: "registration.open",
  requireEmailVerification: "registration.requireEmailVerification",
  guestMode: "registration.guestMode",
  lessonReviewRequired: "curriculum.lessonReviewRequired",
  maxActiveClaims: "contribution.maxActiveClaims",
  reviewSlaHours: "reviews.slaHours",
  employerVerification: "hiring.employerVerificationRequired",
  jobPostingApproval: "hiring.jobPostingApproval",
  autoHideReported: "moderation.autoHideReported",
  reportThreshold: "moderation.reportEscalationThreshold",
  sessionTimeoutHours: "security.sessionTimeoutHours",
  require2faAdmins: "security.requireMfaForAdmins",
  maintenanceMode: "maintenance.enabled",
  maintenanceMessage: "maintenance.message",
};
export const settingsKeyFor = (field: keyof PlatformSettingsState) => SETTINGS_MAP[field];

function settingsFromConfig(config: Record<string, unknown>): PlatformSettingsState {
  const get = <T>(key: string, fallback: T): T =>
    (config[key] as T | undefined) ?? fallback;
  return {
    siteName: get("platform.siteName", "APTIVERSE"),
    supportEmail: get("platform.supportEmail", ""),
    registrationsOpen: get("registration.open", true),
    requireEmailVerification: get("registration.requireEmailVerification", false),
    guestMode: get("registration.guestMode", true),
    lessonReviewRequired: get("curriculum.lessonReviewRequired", true),
    maxActiveClaims: get("contribution.maxActiveClaims", 1),
    reviewSlaHours: get("reviews.slaHours", 48),
    employerVerification: get("hiring.employerVerificationRequired", true),
    jobPostingApproval: get("hiring.jobPostingApproval", false),
    // Auto-hide does not exist by policy (never auto-enforce); always off.
    autoHideReported: false,
    reportThreshold: get("moderation.reportEscalationThreshold", 5),
    sessionTimeoutHours: get("security.sessionTimeoutHours", 168),
    require2faAdmins: get("security.requireMfaForAdmins", true),
    maintenanceMode: get("maintenance.enabled", false),
    maintenanceMessage: get("maintenance.message", ""),
  };
}

interface OperationsState {
  gate: GateState;
  gateMessage: string | null;
  actor: AdminActor | null;
  counts: Record<string, unknown> | null;
  metrics: PlatformMetric[];
  approvals: Array<Record<string, unknown>>;
  aiUsageNote: string | null;
  analytics: {
    registrationsByDay: Array<{ day: string; count: number }>;
    learningActivityByDay: Array<{ day: string; count: number }>;
    submissionsByDay: Array<{ day: string; count: number }>;
    reportsByCategory: Array<{ category: string; count: number }>;
    decisionsByType: Array<{ type: string; count: number }>;
  } | null;
  view: AdminViewId;
  range: string;
  alertDismissed: boolean;
  lastUpdated: string;
  toast: string | null;
  paletteOpen: boolean;
  exportOpen: boolean;
  inviteOpen: boolean;
  productionChangeOpen: boolean;
  recentAuthOpen: boolean;
  recentAuthUntil: number;
  sensitive: SensitiveRequest | null;

  users: AdminUser[];
  organizations: Organization[];
  content: ContentItem[];
  submissions: SubmissionRow[];
  evidence: EvidenceRow[];
  employers: Employer[];
  listings: JobListingRow[];
  cases: ModerationCase[];
  appeals: Appeal[];
  services: ServiceHealth[];
  incidents: Incident[];
  jobs: BackgroundJob[];
  securityEvents: SecurityEvent[];
  roles: AdminRole[];
  matrix: PermissionMatrix;
  assignments: RoleAssignment[];
  audit: AuditEntry[];
  flags: FeatureFlag[];
  flagHistory: FeatureFlagVersion[];
  settings: PlatformSettingsState;
  announcements: Announcement[];
  tickets: SupportTicket[];
  reviewers: ReviewerWorkload[];
  aiQuota: { monthlyTokenCap: number; perUserDailyCap: number; alertAtPercent: number };

  hydrate: () => Promise<void>;
  refresh: () => void;
  hasPerm: (permission: string) => boolean;
  level: (capability: Capability) => PermissionLevel;
  setView: (v: AdminViewId) => void;
  setRange: (r: string) => void;
  dismissAlert: () => void;
  setToast: (t: string | null) => void;
  setPaletteOpen: (v: boolean) => void;
  setExportOpen: (v: boolean) => void;
  setInviteOpen: (v: boolean) => void;
  setProductionChangeOpen: (v: boolean) => void;
  setRecentAuthOpen: (v: boolean) => void;
  markRecentAuth: () => void;
  requestSensitive: (req: SensitiveRequest) => void;
  clearSensitive: () => void;
  /** Server audit is authoritative; this refetches after a mutation. */
  logAudit: (action: string, target: string, detail: string, outcome?: AuditEntry["outcome"]) => void;

  setUsers: (v: AdminUser[]) => void;
  setOrganizations: (v: Organization[]) => void;
  setContent: (v: ContentItem[]) => void;
  setSubmissions: (v: SubmissionRow[]) => void;
  setEvidence: (v: EvidenceRow[]) => void;
  setEmployers: (v: Employer[]) => void;
  setListings: (v: JobListingRow[]) => void;
  setCases: (v: ModerationCase[]) => void;
  setAppeals: (v: Appeal[]) => void;
  setIncidents: (v: Incident[]) => void;
  setJobs: (v: BackgroundJob[]) => void;
  setSecurityEvents: (v: SecurityEvent[]) => void;
  setRoles: (v: AdminRole[]) => void;
  setMatrix: (v: PermissionMatrix) => void;
  setAssignments: (v: RoleAssignment[]) => void;
  setFlags: (v: FeatureFlag[]) => void;
  addFlagHistory: (v: FeatureFlagVersion) => void;
  setSettings: (v: PlatformSettingsState) => void;
  setAnnouncements: (v: Announcement[]) => void;
  setTickets: (v: SupportTicket[]) => void;
  setAiQuota: (v: OperationsState["aiQuota"]) => void;
}

const emptySettings = settingsFromConfig({});
let refreshTimer: ReturnType<typeof setTimeout> | null = null;

export const useOperationsStore = create<OperationsState>()((set, get) => ({
  gate: "loading",
  gateMessage: null,
  actor: null,
  counts: null,
  metrics: [],
  approvals: [],
  aiUsageNote: null,
  analytics: null,
  view: "overview",
  range: "Last 30 Days",
  alertDismissed: false,
  lastUpdated: "—",
  toast: null,
  paletteOpen: false,
  exportOpen: false,
  inviteOpen: false,
  productionChangeOpen: false,
  recentAuthOpen: false,
  recentAuthUntil: 0,
  sensitive: null,

  users: [], organizations: [], content: [], submissions: [], evidence: [],
  employers: [], listings: [], cases: [], appeals: [], services: [],
  incidents: [], jobs: [], securityEvents: [], roles: [], matrix: {},
  assignments: [], audit: [], flags: [], flagHistory: [],
  settings: emptySettings, announcements: [], tickets: [], reviewers: [],
  aiQuota: { monthlyTokenCap: 0, perUserDailyCap: 0, alertAtPercent: 80 },

  hydrate: async () => {
    try {
      const { item } = await adminApi.bootstrap() as unknown as { item: Record<string, never> };
      const b = item as unknown as Record<string, unknown>;
      const matrixRows = (b.matrix as Array<{ capability: Capability; levels: Record<string, PermissionLevel> }>) ?? [];
      const matrix: PermissionMatrix = {};
      for (const row of matrixRows) {
        for (const [role, level] of Object.entries(row.levels)) {
          matrix[role] = { ...(matrix[role] ?? {}), [row.capability]: level } as Record<Capability, PermissionLevel>;
        }
      }
      const services = ((b.services as Array<Record<string, unknown>>) ?? []).map((s) => ({
        id: String(s.id), name: String(s.name),
        status: (s.status === "operational" ? "operational"
          : s.status === "degraded" ? "degraded" : "outage") as ServiceHealth["status"],
        detail: String(s.detail ?? ""), detailLabel: String(s.detailLabel ?? ""),
        latencyMs: (s.latencyMs as number | null) ?? null,
        errorRate: null, checkedAt: String(s.checkedAt ?? ""),
      }));
      const incidents = ((b.incidents as Array<Record<string, unknown>>) ?? []).map((i) => ({
        id: String(i.id), title: String(i.title),
        severity: i.severity as Incident["severity"],
        status: (i.status === "resolved" || i.status === "closed" ? "resolved"
          : i.status === "monitoring" ? "monitoring"
          : i.status === "contained" ? "identified" : "investigating") as Incident["status"],
        service: String(i.service ?? ""), startedAt: String(i.startedAt ?? ""),
        owner: String(i.owner ?? "Unassigned"),
        updates: (i.updates as Incident["updates"]) ?? [],
      }));
      set({
        gate: "ready", gateMessage: null,
        actor: b.actor as AdminActor,
        counts: b.counts as Record<string, unknown>,
        metrics: (b.metrics as PlatformMetric[]) ?? [],
        approvals: (b.approvals as Array<Record<string, unknown>>) ?? [],
        aiUsageNote: (b.aiUsage as { note?: string } | undefined)?.note ?? null,
        users: (b.users as AdminUser[]) ?? [],
        organizations: (b.organizations as Organization[]) ?? [],
        content: (b.content as ContentItem[]) ?? [],
        submissions: (b.submissions as SubmissionRow[]) ?? [],
        evidence: (b.evidence as EvidenceRow[]) ?? [],
        employers: (b.employers as Employer[]) ?? [],
        listings: (b.listings as JobListingRow[]) ?? [],
        cases: (b.cases as ModerationCase[]) ?? [],
        appeals: (b.appeals as Appeal[]) ?? [],
        services, incidents,
        jobs: (b.jobs as BackgroundJob[]) ?? [],
        securityEvents: (b.securityEvents as SecurityEvent[]) ?? [],
        roles: (b.roles as AdminRole[]) ?? [],
        matrix,
        assignments: (b.assignments as RoleAssignment[]) ?? [],
        audit: (b.audit as AuditEntry[]) ?? [],
        flags: (b.flags as FeatureFlag[]) ?? [],
        flagHistory: (b.flagHistory as FeatureFlagVersion[]) ?? [],
        settings: settingsFromConfig((b.settings as Record<string, unknown>) ?? {}),
        announcements: (b.announcements as Announcement[]) ?? [],
        tickets: (b.tickets as SupportTicket[]) ?? [],
        reviewers: (b.reviewers as ReviewerWorkload[]) ?? [],
        lastUpdated: new Date().toLocaleTimeString(),
      });
      // Analytics is permission-gated separately; failure = unavailable.
      try {
        const a = await adminApi.analytics(30) as { item: OperationsState["analytics"] };
        set({ analytics: a.item });
      } catch { set({ analytics: null }); }
    } catch (err) {
      const e = err as ApiError;
      set({
        gate: e.status === 401 ? "unauthorized" : e.status === 403 ? "forbidden" : "error",
        gateMessage: e.message ?? "Could not load the operations console.",
        actor: null, users: [], organizations: [], cases: [], audit: [],
      });
    }
  },
  refresh: () => {
    void get().hydrate().then(() => set({ toast: "Refreshed from server." }));
  },
  hasPerm: (permission) => Boolean(get().actor?.permissions.includes(permission)),
  level: (capability) => {
    const { actor, matrix } = get();
    if (!actor) return "None";
    const rank: Record<PermissionLevel, number> = {
      Full: 5, Approval: 4, Authorized: 3, Limited: 2, Read: 1, None: 0,
    };
    let best: PermissionLevel = "None";
    for (const role of actor.roles) {
      const level = matrix[role]?.[capability] ?? "None";
      if (rank[level] > rank[best]) best = level;
    }
    return best;
  },
  setView: (view) => set({ view }),
  setRange: (range) => set({ range }),
  dismissAlert: () => set({ alertDismissed: true }),
  setToast: (toast) => set({ toast }),
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  setExportOpen: (exportOpen) => set({ exportOpen }),
  setInviteOpen: (inviteOpen) => set({ inviteOpen }),
  setProductionChangeOpen: (productionChangeOpen) => set({ productionChangeOpen }),
  setRecentAuthOpen: (recentAuthOpen) => set({ recentAuthOpen }),
  markRecentAuth: () => set({ recentAuthUntil: Date.now() + 10 * 60 * 1000 }),
  requestSensitive: (sensitive) => set({ sensitive }),
  clearSensitive: () => set({ sensitive: null }),
  logAudit: () => {
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => void get().hydrate(), 300);
  },

  setUsers: (users) => set({ users }),
  setOrganizations: (organizations) => set({ organizations }),
  setContent: (content) => set({ content }),
  setSubmissions: (submissions) => set({ submissions }),
  setEvidence: (evidence) => set({ evidence }),
  setEmployers: (employers) => set({ employers }),
  setListings: (listings) => set({ listings }),
  setCases: (cases) => set({ cases }),
  setAppeals: (appeals) => set({ appeals }),
  setIncidents: (incidents) => set({ incidents }),
  setJobs: (jobs) => set({ jobs }),
  setSecurityEvents: (securityEvents) => set({ securityEvents }),
  setRoles: (roles) => set({ roles }),
  setMatrix: (matrix) => set({ matrix }),
  setAssignments: (assignments) => set({ assignments }),
  setFlags: (flags) => set({ flags }),
  addFlagHistory: (v) => set((s) => ({ flagHistory: [v, ...s.flagHistory] })),
  setSettings: (settings) => set({ settings }),
  setAnnouncements: (announcements) => set({ announcements }),
  setTickets: (tickets) => set({ tickets }),
  setAiQuota: (aiQuota) => set({ aiQuota }),
}));
