import { api } from "@/lib/api";
/** Recorded decisions and approvals — typed contract; the moderation backend does not exist yet, so the page uses sample state and never pretends these calls are live. */
export const moderationDecisionsApi = {
  recordDecision: (caseId: string, body: unknown) => api(`/api/v1/admin/moderation/cases/${caseId}/decisions`, { method: "POST", body: JSON.stringify(body) }),
  approveDecision: (caseId: string, decisionId: string, body: unknown) => api(`/api/v1/admin/moderation/cases/${caseId}/decisions/${decisionId}/approve`, { method: "POST", body: JSON.stringify(body) }),
};
