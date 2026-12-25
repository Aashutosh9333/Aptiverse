"use client";
import { create } from "zustand";
import type { DialogId, Profile, SectionId } from "../types/settings.types";
import type { SecurityState } from "../types/security.types";
import type { DeviceSession, SecurityEvent } from "../types/session.types";
import type {
  AuthorizedIntegration, BlockedUser, ConnectedAccount, DataExport,
  PendingInvitation, WorkspaceMembership,
} from "../types/integration.types";
import type {
  AccessibilityPrefs, AppearancePrefs, CareerPrefs, EditorPrefs, LanguagePrefs,
  LearningPrefs, MessagingPrefs, NotificationPrefs, PrivacyPrefs, ThemeChoice,
} from "../types/preferences.types";
import { NOTIFICATION_CATEGORIES } from "../data/settings.config";
import { settingsApi } from "../services/settings.api";

// B08 server-backed store: bootstrap from GET /api/v1/me/settings;
// low-risk patches optimistic with rollback; security ops never optimistic.
// Only the non-sensitive theme choice lives in localStorage.

export function applyTheme(choice: ThemeChoice) {
  if (typeof window === "undefined") return;
  const dark = choice === "dark" ||
    (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  localStorage.setItem("aptiverse-theme", dark ? "dark" : "light");
  localStorage.setItem("aptiverse-theme-choice", choice);
}

export interface AccountSummaryState {
  status: string; memberSince: string; emailStatus: string;
  handle: string | null; portfolioVisibility: string;
  lifecycleState: string; deletionScheduledAt: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

interface SettingsState {
  section: SectionId; pendingSection: SectionId | null; dialog: DialogId;
  dialogPayload: string | null; reauthAction: DialogId; toast: string | null;
  dirty: boolean; loaded: boolean;
  profile: Profile; email: string; phone: string | null; avatarUrl: string | null;
  avatarMediaId: string | null; summary: AccountSummaryState;
  appearance: AppearancePrefs; editor: EditorPrefs; language: LanguagePrefs;
  accessibility: AccessibilityPrefs; learning: LearningPrefs; career: CareerPrefs;
  privacy: PrivacyPrefs; notifications: NotificationPrefs; messaging: MessagingPrefs;
  security: SecurityState; sessions: DeviceSession[]; events: SecurityEvent[];
  blocked: BlockedUser[]; connected: ConnectedAccount[];
  integrations: AuthorizedIntegration[]; memberships: WorkspaceMembership[];
  invitations: PendingInvitation[]; exports: DataExport[]; deletionRequested: boolean;
  notificationChannels: Record<string, { available: boolean; reason: string | null }>;
  schedulerAvailable: boolean;
  hydrate: (item: Any) => void; refresh: () => Promise<void>;
  loadSessions: () => Promise<void>; loadEvents: () => Promise<void>;
  loadBlocked: (q?: string) => Promise<void>; loadExports: () => Promise<void>;
  loadOrganizations: () => Promise<void>;
  requestSection: (s: SectionId) => void; confirmLeaveSection: () => void;
  openDialog: (d: DialogId, payload?: string) => void; closeDialog: () => void;
  requireReauth: (action: DialogId, payload?: string) => void; completeReauth: () => void;
  setToast: (t: string | null) => void; setDirty: (d: boolean) => void;
  saveProfile: (p: Profile) => Promise<void>;
  patch: <K extends "appearance" | "editor" | "language" | "accessibility" | "learning" | "career" | "privacy" | "messaging">(
    key: K, partial: Partial<SettingsState[K]>) => void;
  setTheme: (t: ThemeChoice) => void; resetAppearance: () => void;
  toggleNotification: (category: string, channel: "inApp" | "email" | "push") => void;
  patchNotifications: (partial: Partial<NotificationPrefs>) => void;
  unblock: (id: string) => Promise<void>;
  revokeSession: (id: string, password?: string) => Promise<void>;
  requestExport: (format?: "json" | "csv", password?: string) => Promise<void>;
  requestDeletion: (reason?: string, password?: string) => Promise<string>;
}

const defaultMatrix = Object.fromEntries(NOTIFICATION_CATEGORIES.map((c) => [
  c.id, { inApp: true, email: ["reviews", "career", "security"].includes(c.id), push: false },
]));
const fmtDate = (iso: string | null) => iso
  ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso))
  : "—";
const fmtSize = (b: number | null) =>
  b === null ? "—" : b < 1024 ? `${b} B` : `${(b / 1024).toFixed(1)} KB`;

const EVENT_KIND: Record<string, SecurityEvent["kind"]> = {
  login: "sign-in", password_changed: "password", password_reset_requested: "password",
  email_change_requested: "email", email_verified: "email",
  two_factor_enabled: "two-factor", two_factor_disabled: "two-factor",
  recovery_codes_generated: "two-factor", session_revoked: "session",
  sessions_revoked_others: "session", oauth_connected: "account",
  oauth_disconnected: "account", data_export_requested: "export",
  data_export_downloaded: "export", account_deactivated: "account",
  account_reactivated: "account", deletion_requested: "account",
  deletion_cancelled: "account", settings_changed: "account",
};
const EVENT_TITLE: Record<string, string> = {
  login: "Signed in", password_changed: "Password changed",
  password_reset_requested: "Password reset requested",
  email_change_requested: "Email change requested", email_verified: "Email verified",
  two_factor_enabled: "Two-factor enabled", two_factor_disabled: "Two-factor disabled",
  recovery_codes_generated: "Recovery codes generated", session_revoked: "Session revoked",
  sessions_revoked_others: "Other sessions revoked", oauth_connected: "Account connected",
  oauth_disconnected: "Account disconnected", data_export_requested: "Data export requested",
  data_export_downloaded: "Data export downloaded", account_deactivated: "Account deactivated",
  account_reactivated: "Account reactivated", deletion_requested: "Deletion requested",
  deletion_cancelled: "Deletion cancelled", settings_changed: "Settings changed",
};

function patchBodyFor(key: string, p: Record<string, unknown>) {
  const pick = (...keys: string[]) =>
    Object.fromEntries(keys.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]));
  switch (key) {
    case "appearance":
      return { category: "appearance", body: {
        ...(p.theme ? { theme: String(p.theme).toUpperCase() } : {}),
        ...pick("density", "sidebar", "reduceMotion") } };
    case "editor": return { category: "developer", body: p };
    case "language":
      return { category: "localization", body: pick("dateFormat", "timeFormat") };
    case "accessibility": return { category: "accessibility", body: p };
    case "learning":
      return { category: "learning", body: {
        ...pick("dailyGoalMinutes", "weeklyGoalHours", "streakProtection"),
        ...(p.difficulty ? { difficulty: String(p.difficulty).toLowerCase() } : {}),
        ...(p.focusPath ? { focusPathSlug: String(p.focusPath).toLowerCase().replace(/[^a-z0-9]+/g, "-") } : {}),
        ...(p.reminders !== undefined ? { remindersEnabled: p.reminders } : {}) } };
    case "career":
      return { category: "career", body: {
        ...pick("openToOpportunities", "workModes", "salaryVisible"),
        ...(p.roles !== undefined ? { desiredRoles: String(p.roles).split(",").map((s) => s.trim()).filter(Boolean) } : {}),
        ...(p.locations !== undefined ? { locations: String(p.locations).split(",").map((s) => s.trim()).filter(Boolean) } : {}),
        ...(p.recruiterDiscovery !== undefined ? { recruiterDiscoverable: p.recruiterDiscovery } : {}) } };
    case "privacy":
      return { category: "privacy", body: {
        ...pick("profileVisibility", "portfolioVisibility", "locationVisible",
          "searchDiscoverable", "recruiterDiscoverable", "allowContact"),
        ...(p.evidenceDefault ? { evidenceDefaultVisibility: p.evidenceDefault } : {}),
        ...(p.emailVisible !== undefined ? { showContactEmail: p.emailVisible } : {}),
        ...(p.activityVisible !== undefined
          ? { activityVisibility: p.activityVisible ? "public" : "private" } : {}) } };
    case "messaging":
      return { category: "messaging", body: {
        ...pick("readReceipts", "typingIndicators", "messageRequests",
          "recruiterMessages", "groupInvitations", "messageNotifications"),
        ...(p.whoCanMessage ? { directMessages: p.whoCanMessage } : {}),
        ...(p.presence ? { presenceVisibility: p.presence } : {}) } };
    default: return null;
  }
}

export const useSettingsStore = create<SettingsState>()((set, get) => ({
  section: "account", pendingSection: null, dialog: null, dialogPayload: null,
  reauthAction: null, toast: null, dirty: false, loaded: false,
  profile: { firstName: "", lastName: "", username: "", headline: "", location: "", timezone: "Asia/Kolkata", bio: "" },
  email: "", phone: null, avatarUrl: null, avatarMediaId: null,
  summary: { status: "Active", memberSince: "—", emailStatus: "—", handle: null, portfolioVisibility: "private", lifecycleState: "active", deletionScheduledAt: null },
  appearance: { theme: "system", density: "comfortable", sidebar: "remember", reduceMotion: false },
  editor: { fontSize: 14, tabSize: 2, wordWrap: true, minimap: false },
  language: { language: "English", region: "India", dateFormat: "DD MMM YYYY", timeFormat: "12h" },
  accessibility: { fontScale: 100, highContrast: false, focusHighlight: true, screenReaderHints: false },
  learning: { dailyGoalMinutes: 60, weeklyGoalHours: 10, focusPath: "JavaScript Mastery", difficulty: "Adaptive", reminders: true, streakProtection: true },
  career: { openToOpportunities: false, roles: "", locations: "", workModes: [], salaryVisible: false, recruiterDiscovery: false },
  privacy: { profileVisibility: "private", portfolioVisibility: "private", emailVisible: false, locationVisible: false, activityVisible: false, evidenceDefault: "private", searchDiscoverable: true, recruiterDiscoverable: false, allowContact: false },
  notifications: { matrix: defaultMatrix, digest: "off", quietEnabled: false, quietStart: "22:00", quietEnd: "07:00" },
  messaging: { whoCanMessage: "connections", readReceipts: true, typingIndicators: true, presence: "connections", messageRequests: true, recruiterMessages: "connections", groupInvitations: "connections", messageNotifications: true },
  security: { twoFactor: false, recoveryGenerated: false, passkeys: [], hasPassword: false, emailVerified: false },
  sessions: [], events: [], blocked: [], connected: [], integrations: [],
  memberships: [], invitations: [], exports: [], deletionRequested: false,
  notificationChannels: { inApp: { available: true, reason: null }, email: { available: false, reason: null }, push: { available: false, reason: null } },
  schedulerAvailable: false,

  hydrate: (item) => {
    const parts = String(item.general.name ?? "").split(" ");
    const theme = String(item.appearance.theme).toLowerCase() as ThemeChoice;
    set({
      loaded: true,
      profile: {
        firstName: parts[0] ?? "", lastName: parts.slice(1).join(" "),
        username: item.general.handle ?? "", headline: item.general.headline ?? "",
        location: item.general.location ?? "", timezone: item.localization.timezone,
        bio: item.general.bio ?? "",
      },
      email: item.account.email,
      avatarUrl: item.account.image ?? null,
      avatarMediaId: item.general.avatarMediaId ?? null,
      summary: {
        status: item.account.lifecycleState === "active" ? "Active" : item.account.lifecycleState,
        memberSince: fmtDate(item.account.memberSince),
        emailStatus: item.account.emailVerified ? "Verified" : "Not verified",
        handle: item.general.handle,
        portfolioVisibility: item.privacy.portfolioVisibility,
        lifecycleState: item.account.lifecycleState,
        deletionScheduledAt: item.account.deletionScheduledAt,
      },
      deletionRequested: item.account.lifecycleState === "deletion_pending",
      appearance: { theme, density: item.appearance.density, sidebar: item.appearance.sidebar, reduceMotion: item.appearance.reduceMotion },
      editor: { fontSize: item.developer.fontSize, tabSize: item.developer.tabSize, wordWrap: item.developer.wordWrap, minimap: item.developer.minimap },
      language: { language: "English", region: "India", dateFormat: item.localization.dateFormat, timeFormat: item.localization.timeFormat },
      accessibility: item.accessibility,
      learning: {
        dailyGoalMinutes: item.learning.dailyGoalMinutes,
        weeklyGoalHours: item.learning.weeklyGoalHours,
        focusPath: item.learning.focusPathSlug ?? "JavaScript Mastery",
        difficulty: String(item.learning.difficulty).replace(/^./, (c: string) => c.toUpperCase()),
        reminders: item.learning.remindersEnabled,
        streakProtection: item.learning.streakProtection,
      },
      career: {
        openToOpportunities: item.career.openToOpportunities,
        roles: (item.career.desiredRoles ?? []).join(", "),
        locations: (item.career.locations ?? []).join(", "),
        workModes: item.career.workModes ?? [],
        salaryVisible: item.career.salaryVisible,
        recruiterDiscovery: item.career.recruiterDiscoverable,
      },
      privacy: {
        profileVisibility: item.privacy.profileVisibility,
        portfolioVisibility: item.privacy.portfolioVisibility,
        emailVisible: item.privacy.showContactEmail,
        locationVisible: item.privacy.locationVisible,
        activityVisible: item.privacy.activityVisibility === "public",
        evidenceDefault: item.privacy.evidenceDefaultVisibility,
        searchDiscoverable: item.privacy.searchDiscoverable,
        recruiterDiscoverable: item.privacy.recruiterDiscoverable,
        allowContact: item.privacy.allowContact,
      },
      notificationChannels: item.notifications.channels ?? { inApp: { available: true, reason: null }, email: { available: false, reason: null }, push: { available: false, reason: null } },
      schedulerAvailable: Boolean(item.notifications.schedule.schedulerAvailable),
      notifications: {
        matrix: { ...defaultMatrix, ...item.notifications.matrix },
        digest: item.notifications.schedule.digest,
        quietEnabled: item.notifications.schedule.quietEnabled,
        quietStart: item.notifications.schedule.quietStart,
        quietEnd: item.notifications.schedule.quietEnd,
      },
      messaging: {
        whoCanMessage: item.messaging.directMessages,
        readReceipts: item.messaging.readReceipts,
        typingIndicators: item.messaging.typingIndicators,
        presence: item.messaging.presenceVisibility,
        messageRequests: item.messaging.messageRequests,
        recruiterMessages: item.messaging.recruiterMessages,
        groupInvitations: item.messaging.groupInvitations,
        messageNotifications: item.messaging.messageNotifications,
      },
      security: {
        twoFactor: item.security.twoFactorEnabled,
        recoveryGenerated: item.security.twoFactorEnabled,
        passkeys: [], hasPassword: item.security.hasPassword,
        emailVerified: item.security.emailVerified,
      },
      connected: [
        { id: "google", provider: "Google", handle: null, connected: item.security.providers.google.connected, configured: item.security.providers.google.configured, scopes: [] },
        { id: "github", provider: "GitHub", handle: null, connected: item.security.providers.github.connected, configured: item.security.providers.github.configured, scopes: item.security.providers.github.connected ? ["read:user"] : [] },
        { id: "linkedin", provider: "LinkedIn", handle: null, connected: false, configured: false, scopes: [] },
      ],
    });
    applyTheme(theme);
    document.documentElement.style.fontSize = `${item.accessibility.fontScale}%`;
    document.documentElement.dataset.contrast = item.accessibility.highContrast ? "high" : "normal";
    document.documentElement.dataset.reduceMotion = item.appearance.reduceMotion ? "true" : "false";
  },
  refresh: async () => { get().hydrate((await settingsApi.bootstrap()).item); },
  loadSessions: async () => {
    const { items } = await settingsApi.sessions();
    set({ sessions: items.map((s: Any) => ({
      id: s.id, device: s.device ?? "Unknown device",
      browser: s.browser ?? "Unknown browser", location: "Location not collected",
      ip: s.ipMasked ?? "—", lastActive: s.current ? "Active now" : fmtDate(s.lastActiveAt),
      current: s.current })) });
  },
  loadEvents: async () => {
    const { items } = await settingsApi.events();
    set({ events: items.map((e: Any) => ({
      id: e.id, kind: EVENT_KIND[e.type] ?? "account",
      title: EVENT_TITLE[e.type] ?? e.type,
      detail: [e.browser, e.device, e.ipMasked ? `IP ${e.ipMasked}` : null].filter(Boolean).join(" · ") || "—",
      at: fmtDate(e.createdAt) })) });
  },
  loadBlocked: async (q) => {
    const { items } = await settingsApi.blocked(q);
    set({ blocked: items.map((b: Any) => ({
      id: b.user.userId, name: b.user.name,
      handle: b.user.handle ? `@${b.user.handle}` : "",
      blockedAt: fmtDate(b.createdAt), reason: "" })) });
  },
  loadExports: async () => {
    const { items } = await settingsApi.exports();
    set({ exports: items.map((e: Any) => ({
      id: e.id, requestedAt: fmtDate(e.createdAt), status: e.status,
      size: fmtSize(e.sizeBytes), format: e.format })) });
  },
  loadOrganizations: async () => {
    const { memberships, invitations } = await settingsApi.organizations();
    set({
      memberships: memberships.map((m: Any) => ({
        id: m.organizationId, name: m.name, role: m.role,
        members: m.members, personal: false, slug: m.slug })),
      invitations: invitations.map((i: Any) => ({
        id: i.id, workspace: i.organization, invitedBy: i.invitedBy ?? "—",
        role: i.role, expires: fmtDate(i.expiresAt) })),
    });
  },
  requestSection: (s) => {
    if (s === get().section) return;
    if (get().dirty) set({ pendingSection: s, dialog: "unsaved" });
    else set({ section: s });
  },
  confirmLeaveSection: () => set((st) => ({
    section: st.pendingSection ?? st.section, pendingSection: null, dirty: false, dialog: null })),
  openDialog: (d, payload) => set({ dialog: d, dialogPayload: payload ?? null }),
  closeDialog: () => set({ dialog: null, dialogPayload: null, reauthAction: null }),
  // Dialogs collect the password where the server requires it; no
  // client-side "reauthenticated" flag is trusted.
  requireReauth: (action, payload) => set({ dialog: action, dialogPayload: payload ?? null }),
  completeReauth: () => set((st) => ({ dialog: st.reauthAction, reauthAction: null })),
  setToast: (toast) => set({ toast }),
  setDirty: (dirty) => set({ dirty }),
  saveProfile: async (profile) => {
    const prev = get().profile;
    try {
      if (profile.username && profile.username !== prev.username) {
        await settingsApi.changeHandle(profile.username);
      }
      const { item } = await settingsApi.patchCategory("general", {
        name: `${profile.firstName} ${profile.lastName}`.trim(),
        headline: profile.headline, bio: profile.bio, location: profile.location,
      });
      if (profile.timezone !== prev.timezone) {
        await settingsApi.patchCategory("localization", { timezone: profile.timezone });
      }
      get().hydrate(item);
      set({ dirty: false, toast: "Profile saved." });
    } catch (err) {
      set({ toast: err instanceof Error ? err.message : "Could not save profile." });
      throw err;
    }
  },
  patch: (key, partial) => {
    const prev = get()[key];
    set((st) => ({ [key]: { ...(st[key] as object), ...partial } } as Partial<SettingsState>));
    if (key === "accessibility") {
      const a = { ...get().accessibility };
      document.documentElement.style.fontSize = `${a.fontScale}%`;
      document.documentElement.dataset.contrast = a.highContrast ? "high" : "normal";
    }
    if (key === "appearance") {
      document.documentElement.dataset.reduceMotion = get().appearance.reduceMotion ? "true" : "false";
    }
    const mapped = patchBodyFor(key, partial as Record<string, unknown>);
    if (!mapped || !Object.keys(mapped.body).length) return;
    settingsApi.patchCategory(mapped.category, mapped.body)
      .then(({ item }) => get().hydrate(item))
      .catch((err) => {
        set({ [key]: prev } as Partial<SettingsState>);
        get().setToast(err instanceof Error ? err.message : "Could not save. Change reverted.");
      });
  },
  setTheme: (theme) => { applyTheme(theme); get().patch("appearance", { theme }); },
  resetAppearance: () => {
    applyTheme("system");
    get().patch("appearance", { theme: "system", density: "comfortable", sidebar: "remember", reduceMotion: false });
    set({ toast: "Appearance reset to defaults." });
  },
  toggleNotification: (category, channel) => {
    const prev = get().notifications;
    const next = !prev.matrix[category]?.[channel];
    if (category === "security" && channel !== "push" && !next) {
      set({ toast: "Security notifications are essential and cannot be turned off." });
      return;
    }
    set({ notifications: { ...prev, matrix: { ...prev.matrix,
      [category]: { ...prev.matrix[category], [channel]: next } } } });
    settingsApi.patchCategory("notifications", { matrix: { [category]: { [channel]: next } } })
      .then(({ item }) => get().hydrate(item))
      .catch((err) => {
        set({ notifications: prev });
        get().setToast(err instanceof Error ? err.message : "Could not save. Change reverted.");
      });
  },
  patchNotifications: (partial) => {
    const prev = get().notifications;
    set({ notifications: { ...prev, ...partial } });
    const body: Record<string, unknown> = {};
    if (partial.digest) body.digest = partial.digest;
    if (partial.quietEnabled !== undefined) body.quietEnabled = partial.quietEnabled;
    if (partial.quietStart) body.quietStart = partial.quietStart;
    if (partial.quietEnd) body.quietEnd = partial.quietEnd;
    if (!Object.keys(body).length) return;
    settingsApi.patchCategory("notification-schedule", body)
      .then(({ item }) => get().hydrate(item))
      .catch((err) => {
        set({ notifications: prev });
        get().setToast(err instanceof Error ? err.message : "Could not save. Change reverted.");
      });
  },
  unblock: async (id) => {
    await settingsApi.unblock(id);
    set((st) => ({ blocked: st.blocked.filter((b) => b.id !== id), toast: "User unblocked." }));
  },
  revokeSession: async (id, password) => {
    await settingsApi.revokeSession(id, password);
    set((st) => ({ sessions: st.sessions.filter((s) => s.id !== id),
      toast: "Session revoked. That device is signed out." }));
  },
  requestExport: async (format = "json", password) => {
    const { item } = await settingsApi.requestExport(format, password);
    await get().loadExports();
    set({ toast: item.status === "ready"
      ? "Your export is ready to download."
      : "Export requested. It will appear in your export history." });
  },
  requestDeletion: async (reason, password) => {
    const result = await settingsApi.requestDeletion(reason, password);
    set({ deletionRequested: true });
    await get().refresh().catch(() => {});
    return result.message;
  },
}));
