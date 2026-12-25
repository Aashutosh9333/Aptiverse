import { api } from "@/lib/api";
/** Moderation case lifecycle — typed contract; the moderation backend does not exist yet, so the page uses sample state and never pretends these calls are live. */
export const moderationCasesApi = {
  getCase: (id: string) => api(`/api/v1/admin/moderation/cases/${id}`),
  assign: (id: string, body: unknown) => api(`/api/v1/admin/moderation/cases/${id}/assign`, { method: "POST", body: JSON.stringify(body) }),
  escalate: (id: string, body: unknown) => api(`/api/v1/admin/moderation/cases/${id}/escalate`, { method: "POST", body: JSON.stringify(body) }),
  resolve: (id: string, body: unknown) => api(`/api/v1/admin/moderation/cases/${id}/resolve`, { method: "POST", body: JSON.stringify(body) }),
  reopen: (id: string, body: unknown) => api(`/api/v1/admin/moderation/cases/${id}/reopen`, { method: "POST", body: JSON.stringify(body) }),
  merge: (id: string, body: unknown) => api(`/api/v1/admin/moderation/cases/${id}/merge`, { method: "POST", body: JSON.stringify(body) }),
};
