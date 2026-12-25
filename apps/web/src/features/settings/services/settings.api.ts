import { api } from "@/lib/api";

// B08 real settings API client. Cookies carry the Better Auth session;
// no tokens or secrets are stored client-side. Security operations are
// server-confirmed only (no optimistic password/MFA/revocation/deletion).

const BASE = "/api/v1/me/settings";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export const settingsApi = {
  bootstrap: () => api<{ item: Any }>(BASE),
  patchCategory: (category: string, body: Record<string, unknown>) =>
    api<{ item: Any }>(`${BASE}/${category}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  changeHandle: (handle: string) =>
    api("/api/v1/me/handle", { method: "PATCH", body: JSON.stringify({ handle }) }),
  changePassword: (currentPassword: string, newPassword: string) =>
    api(`${BASE}/security/password/change`, {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword, revokeOtherSessions: true }),
    }),
  setPassword: (newPassword: string) =>
    api(`${BASE}/security/password/set`, {
      method: "POST",
      body: JSON.stringify({ newPassword }),
    }),
  resendVerification: () =>
    api(`${BASE}/security/email/resend-verification`, { method: "POST", body: "{}" }),
  changeEmail: (newEmail: string, password?: string) =>
    api<{ message: string }>(`${BASE}/security/email/change`, {
      method: "POST",
      body: JSON.stringify({ newEmail, ...(password ? { password } : {}) }),
    }),
  enableTwoFactor: (password: string) =>
    api<{ totpURI: string | null; backupCodes: string[] }>(
      `${BASE}/security/two-factor/enable`,
      { method: "POST", body: JSON.stringify({ password }) },
    ),
  verifyTwoFactor: (code: string) =>
    api(`${BASE}/security/two-factor/verify`, {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
  disableTwoFactor: (password: string) =>
    api(`${BASE}/security/two-factor/disable`, {
      method: "POST",
      body: JSON.stringify({ password }),
    }),
  backupCodes: (password: string) =>
    api<{ backupCodes: string[] }>(`${BASE}/security/two-factor/backup-codes`, {
      method: "POST",
      body: JSON.stringify({ password }),
    }),
  sessions: () => api<{ items: Any[] }>(`${BASE}/security/sessions`),
  revokeSession: (id: string, password?: string) =>
    api(`${BASE}/security/sessions/${id}`, {
      method: "DELETE",
      body: JSON.stringify(password ? { password } : {}),
    }),
  revokeOtherSessions: (password?: string) =>
    api(`${BASE}/security/sessions/revoke-others`, {
      method: "POST",
      body: JSON.stringify(password ? { password } : {}),
    }),
  events: (cursor?: string) =>
    api<{ items: Any[]; nextCursor: string | null }>(
      `${BASE}/security/events?limit=30${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
    ),
  connected: () => api<{ items: Any[]; hasPassword: boolean }>(`${BASE}/connected-accounts`),
  disconnect: (provider: string, password?: string) =>
    api(`${BASE}/connected-accounts/${provider}`, {
      method: "DELETE",
      body: JSON.stringify(password ? { password } : {}),
    }),
  /** Official Better Auth OAuth linking (state/PKCE handled server-side). */
  linkSocial: (provider: "google" | "github") =>
    api<{ url?: string; redirect?: boolean }>("/api/auth/link-social", {
      method: "POST",
      body: JSON.stringify({ provider, callbackURL: "/settings" }),
    }),
  blocked: (q?: string) =>
    api<{ items: Any[] }>(`${BASE}/blocked${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  block: (userId: string) =>
    api(`${BASE}/blocked`, { method: "POST", body: JSON.stringify({ userId }) }),
  unblock: (userId: string) =>
    api(`${BASE}/blocked/${encodeURIComponent(userId)}`, { method: "DELETE" }),
  exports: () => api<{ items: Any[]; sections: string[] }>(`${BASE}/data/exports`),
  requestExport: (format: "json" | "csv", password?: string) =>
    api<{ item: Any }>(`${BASE}/data/exports`, {
      method: "POST",
      body: JSON.stringify({ format, ...(password ? { password } : {}) }),
    }),
  deleteExport: (id: string) =>
    api(`${BASE}/data/exports/${id}`, { method: "DELETE" }),
  exportDownloadUrl: (id: string) => `${BASE}/data/exports/${id}/download`,
  deactivate: (password?: string) =>
    api<{ message: string }>(`${BASE}/lifecycle/deactivate`, {
      method: "POST",
      body: JSON.stringify({ confirm: "DEACTIVATE", ...(password ? { password } : {}) }),
    }),
  reactivate: () =>
    api(`${BASE}/lifecycle/reactivate`, { method: "POST", body: "{}" }),
  requestDeletion: (reason?: string, password?: string) =>
    api<{ deletionScheduledAt: string; message: string }>(`${BASE}/lifecycle/deletion`, {
      method: "POST",
      body: JSON.stringify({
        confirm: "DELETE",
        ...(reason ? { reason } : {}),
        ...(password ? { password } : {}),
      }),
    }),
  cancelDeletion: () =>
    api(`${BASE}/lifecycle/deletion/cancel`, { method: "POST", body: "{}" }),
  leaveOrganization: (id: string) =>
    api(`${BASE}/organizations/${id}/leave`, { method: "POST", body: "{}" }),
  organizations: () =>
    api<{ memberships: Any[]; invitations: Any[] }>(`${BASE}/organizations`),
  uploadAvatar: async (file: File) => {
    const res = await fetch("/api/v1/me/media/avatar", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": file.type, "x-file-name": file.name },
      body: file,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message ?? "Avatar upload failed.");
    return data as { item: { id: string; url: string } };
  },
  deleteMedia: (id: string) => api(`/api/v1/me/media/${id}`, { method: "DELETE" }),
  signOut: () => api("/api/auth/sign-out", { method: "POST", body: "{}" }),
};
