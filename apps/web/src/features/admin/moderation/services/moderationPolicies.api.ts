import { api } from "@/lib/api";
/** Versioned platform policies (shared with P32) — typed contract; the moderation backend does not exist yet, so the page uses sample state and never pretends these calls are live. */
export const moderationPoliciesApi = {
  listPolicies: () => api(`/api/v1/admin/moderation/policies`),
  getPolicy: (code: string, version: string) => api(`/api/v1/admin/moderation/policies/${code}?version=${version}`),
};
