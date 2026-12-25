import { api } from "@/lib/api";
/** Appeals and appeal decisions — typed contract; the moderation backend does not exist yet, so the page uses sample state and never pretends these calls are live. */
export const moderationAppealsApi = {
  listAppeals: (caseId: string) => api(`/api/v1/admin/moderation/cases/${caseId}/appeals`),
  decideAppeal: (caseId: string, appealId: string, body: unknown) => api(`/api/v1/admin/moderation/cases/${caseId}/appeals/${appealId}/decision`, { method: "POST", body: JSON.stringify(body) }),
};
