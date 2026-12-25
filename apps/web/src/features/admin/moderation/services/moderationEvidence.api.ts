import { api } from "@/lib/api";
/** Investigation evidence — typed contract; the moderation backend does not exist yet, so the page uses sample state and never pretends these calls are live. */
export const moderationEvidenceApi = {
  listEvidence: (caseId: string) => api(`/api/v1/admin/moderation/cases/${caseId}/evidence`),
  addEvidence: (caseId: string, body: unknown) => api(`/api/v1/admin/moderation/cases/${caseId}/evidence`, { method: "POST", body: JSON.stringify(body) }),
  reviewEvidence: (caseId: string, evidenceId: string, body: unknown) => api(`/api/v1/admin/moderation/cases/${caseId}/evidence/${evidenceId}/review`, { method: "POST", body: JSON.stringify(body) }),
};
