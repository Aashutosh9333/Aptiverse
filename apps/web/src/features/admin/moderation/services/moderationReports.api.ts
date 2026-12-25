import { api } from "@/lib/api";
/** Associated user reports — typed contract; the moderation backend does not exist yet, so the page uses sample state and never pretends these calls are live. */
export const moderationReportsApi = {
  listReports: (caseId: string) => api(`/api/v1/admin/moderation/cases/${caseId}/reports`),
};
