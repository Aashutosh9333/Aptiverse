import { api } from "@/lib/api";
/** Enforcement actions and reversals — typed contract; the moderation backend does not exist yet, so the page uses sample state and never pretends these calls are live. */
export const moderationEnforcementApi = {
  applyRestriction: (caseId: string, body: unknown) => api(`/api/v1/admin/moderation/cases/${caseId}/enforcement`, { method: "POST", body: JSON.stringify(body) }),
  reverse: (caseId: string, actionId: string, body: unknown) => api(`/api/v1/admin/moderation/cases/${caseId}/enforcement/${actionId}/reverse`, { method: "POST", body: JSON.stringify(body) }),
};
