// B10 real admin API client. Every mutation goes to the server and the
// store refetches — no optimistic enforcement/permission changes, no mock
// fallback. Errors surface as ApiError with stable codes (MFA_REQUIRED,
// REAUTH_REQUIRED, ADMIN_FORBIDDEN, ...).
import { api } from "@/lib/api";

const post = <T>(path: string, body: unknown) =>
  api<T>(path, { method: "POST", body: JSON.stringify(body) });
const patch = <T>(path: string, body: unknown) =>
  api<T>(path, { method: "PATCH", body: JSON.stringify(body) });

export const adminApi = {
  bootstrap: () => api<{ item: Record<string, never> }>("/api/v1/admin/bootstrap"),
  overview: () => api<{ item: Record<string, unknown> }>("/api/v1/admin/overview"),
  analytics: (days = 30) =>
    api<{ item: Record<string, unknown> }>(`/api/v1/admin/analytics?days=${days}`),
  users: (q = "") => api<{ items: unknown[] }>(`/api/v1/admin/users${q}`),
  user: (id: string) => api<{ item: Record<string, unknown> }>(`/api/v1/admin/users/${id}`),
  enforceUser: (id: string, body: unknown) => post(`/api/v1/admin/users/${id}/enforcement`, body),
  reverseEnforcement: (id: string, body: unknown) =>
    post(`/api/v1/admin/enforcement/${id}/reverse`, body),
  revokeSessions: (id: string, reason: string) =>
    post(`/api/v1/admin/users/${id}/sessions/revoke`, { reason }),
  organizations: () => api<{ items: unknown[] }>("/api/v1/admin/organizations?limit=100"),
  verifyOrganization: (id: string, decision: "verified" | "rejected", note?: string) =>
    post(`/api/v1/admin/organizations/${id}/verification`, { decision, note }),
  suspendOrganization: (id: string, suspended: boolean, note?: string) =>
    post(`/api/v1/admin/organizations/${id}/suspension`, { suspended, note }),
  roles: () => api<{ items: unknown[] }>("/api/v1/admin/roles"),
  createRole: (body: unknown) => post("/api/v1/admin/roles", body),
  updateRole: (id: string, body: unknown) => patch(`/api/v1/admin/roles/${id}`, body),
  assignments: () => api<{ items: unknown[] }>("/api/v1/admin/role-assignments"),
  assignRole: (body: unknown) => post("/api/v1/admin/role-assignments", body),
  revokeAssignment: (id: string, body: unknown) =>
    post(`/api/v1/admin/role-assignments/${id}/revoke`, body),
  permissions: () => api<Record<string, unknown>>("/api/v1/admin/permissions"),
  queue: (q = "") => api<{ items: unknown[]; counts: Record<string, number> }>(
    `/api/v1/admin/moderation/queue${q}`,
  ),
  caseFromReport: (reportId: string) =>
    post(`/api/v1/admin/moderation/cases/from-report/${reportId}`, {}),
  assignCase: (id: string, body: unknown) =>
    post(`/api/v1/admin/moderation/cases/${id}/assign`, body),
  appeals: () => api<{ items: unknown[] }>("/api/v1/admin/appeals"),
  assignAppeal: (id: string, body: unknown) => post(`/api/v1/admin/appeals/${id}/assign`, body),
  decideAppeal: (id: string, body: unknown) => post(`/api/v1/admin/appeals/${id}/decide`, body),
  approvals: () => api<{ items: unknown[] }>("/api/v1/admin/approvals?status=pending"),
  decideApproval: (id: string, body: unknown) => post(`/api/v1/admin/approvals/${id}/decide`, body),
  audit: (q = "") => api<{ items: unknown[] }>(`/api/v1/admin/audit${q}`),
  flags: () => api<{ items: unknown[] }>("/api/v1/admin/feature-flags"),
  updateFlag: (key: string, body: unknown) => patch(`/api/v1/admin/feature-flags/${key}`, body),
  config: () => api<{ items: unknown[] }>("/api/v1/admin/config"),
  updateConfig: (body: unknown) => patch("/api/v1/admin/config", body),
  announcements: () => api<{ items: unknown[] }>("/api/v1/admin/announcements"),
  createAnnouncement: (body: unknown) => post("/api/v1/admin/announcements", body),
  updateAnnouncement: (id: string, body: unknown) =>
    patch(`/api/v1/admin/announcements/${id}`, body),
  incidents: () => api<{ items: unknown[] }>("/api/v1/admin/incidents"),
  createIncident: (body: unknown) => post("/api/v1/admin/incidents", body),
  updateIncident: (id: string, body: unknown) => patch(`/api/v1/admin/incidents/${id}`, body),
  health: () => api<{ item: Record<string, unknown> }>("/api/v1/admin/health"),
  jobs: () => api<{ item: Record<string, unknown> }>("/api/v1/admin/jobs"),
  runJob: (key: string) => post(`/api/v1/admin/jobs/${key}/run`, {}),
  retryJob: (runId: string) => post(`/api/v1/admin/jobs/runs/${runId}/retry`, {}),
  exports: () => api<{ items: unknown[] }>("/api/v1/admin/exports"),
  requestExport: (body: unknown) => post("/api/v1/admin/exports", body),
  supportTickets: () => api<{ items: unknown[] }>("/api/v1/admin/support/tickets"),
  updateTicket: (id: string, body: unknown) => patch(`/api/v1/admin/support/tickets/${id}`, body),
  securityEvents: () => api<{ items: unknown[] }>("/api/v1/admin/security-events"),
  content: () => api<{ items: unknown[] }>("/api/v1/admin/content"),
};

// Transient recent-auth password (memory only, never persisted/logged).
let recentPassword: string | null = null;
export function setRecentPassword(p: string | null) { recentPassword = p; }
export function sensitiveBody<T extends Record<string, unknown>>(body: T): T {
  return recentPassword ? { ...body, currentPassword: recentPassword } : body;
}
export function adminErrorMessage(err: unknown): string {
  const e = err as { code?: string; message?: string };
  if (e.code === "MFA_REQUIRED") return "MFA required: enrol TOTP in Settings → Security before this high-risk action.";
  if (e.code === "REAUTH_REQUIRED") return "Recent authentication required: confirm your password and retry.";
  return e.message ?? "The action failed. Nothing was changed.";
}
/** Run a server mutation, toast the outcome, refetch (never optimistic). */
export async function runAdminAction(
  setToast: (t: string | null) => void,
  logAudit: (a: string, t: string, d: string) => void,
  fn: () => Promise<unknown>,
  success: string,
): Promise<boolean> {
  try {
    await fn();
    setToast(success);
    logAudit("admin.action", "", success);
    return true;
  } catch (err) {
    setToast(adminErrorMessage(err));
    return false;
  }
}
