import { api } from "@/lib/api";

// B05 real jobs/applications API client + DTO types (P20/P21/P22).
// Server state lives in TanStack Query; no sample fallback anywhere.

export interface JobDto {
  id: string; slug: string; title: string; category: string;
  description: string; responsibilities: string[]; requirements: string[];
  benefits: string[]; employmentType: string; workplaceType: string;
  location: string; experience: { minYears: number; maxYears: number | null };
  salary: { min: number | null; max: number | null; currency: string; period: string; visible: boolean };
  status: string; availability: string; acceptingApplications: boolean;
  applicationMethod: string; externalUrl: string | null; positions: number;
  publishedAt: string | null; deadlineAt: string | null;
  isDemo: boolean; demoLabel: string | null;
  organization: {
    id: string; slug: string; name: string; description: string;
    industry: string; sizeLabel: string; headquarters: string;
    websiteUrl: string | null; verification: string; verified: boolean;
    isDemo: boolean; demoLabel: string | null;
  };
  skills: { required: string[]; preferred: string[] };
  href: string; saved?: boolean;
  screeningQuestions?: ScreeningQuestion[];
  myApplication?: { id: string; status: string } | null;
  matchCoveragePercent?: number | null;
  recommendationReasons?: string[];
}
export interface ScreeningQuestion {
  id: string; prompt: string; type: string; required: boolean;
  options: string[] | null; minValue: number | null; maxValue: number | null;
  maxLength: number | null; position: number;
}
export interface MatchSkill {
  name: string; kind: string; representation: string;
  verificationLevel: number | null; verificationLabel: string | null;
  evidenceIds: string[]; learningSignals: string[]; points: number;
}
export interface MatchDto {
  coveragePercent: number | null; methodology: string; disclaimer: string;
  required: { total: number; represented: number; skills: MatchSkill[] };
  preferred: { total: number; represented: number; skills: MatchSkill[] };
  gaps: { name: string; kind: string; suggestion: string }[];
}
export interface ApplicationDto {
  id: string; source: string; status: string; job: JobDto | null;
  external: { company: string; title: string; url: string | null; appliedAt: string | null; label: string } | null;
  submittedAt: string | null; withdrawnAt: string | null;
  createdAt: string; updatedAt: string; version: number;
  interviews: InterviewDto[];
  candidate?: {
    fullName: string; email: string; phone: string; location: string;
    coverLetter: string; links: Record<string, string> | null;
    includePortfolio: boolean; consentShare: boolean;
  };
  documents?: DocumentDto[];
  evidenceSelections?: { id: string; kind: string; evidenceId: string | null; projectEnrollmentId: string | null }[];
  answers?: { id: string; questionId: string | null; prompt: string; type: string; value: unknown }[];
}
export interface DocumentDto {
  id: string; kind: string; fileName: string; mimeType: string;
  sizeBytes: number; applicationId: string | null; createdAt: string;
}
export interface InterviewDto {
  id: string; applicationId: string; scheduledAt: string; timezone: string;
  durationMinutes: number; type: string; location: string | null;
  meetingUrl: string | null; status: string;
  job?: JobDto | null; applicationStatus?: string;
}
export interface PageMeta { total: number; page: number; limit: number; pageCount: number; hasMore: boolean }

const qs = (params: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};

export const jobsApi = {
  list: (params: Record<string, string | number | undefined>) =>
    api<{ items: JobDto[]; meta: PageMeta }>(`/api/v1/jobs${qs(params)}`),
  get: (id: string) => api<{ item: JobDto }>(`/api/v1/jobs/${encodeURIComponent(id)}`),
  related: (id: string) => api<{ items: JobDto[] }>(`/api/v1/jobs/${encodeURIComponent(id)}/related`),
  categories: () => api<{ items: { category: string; count: number }[] }>("/api/v1/jobs/categories"),
  filters: () => api<Record<string, { value: string; count: number }[]>>("/api/v1/jobs/filters"),
  recommended: () => api<{ items: JobDto[]; personalized: boolean }>("/api/v1/jobs/recommended?limit=20"),
  match: (id: string) => api<{ item: MatchDto }>(`/api/v1/jobs/${encodeURIComponent(id)}/match`),
  saved: () => api<{ items: JobDto[]; meta: PageMeta }>("/api/v1/me/saved-jobs?limit=50"),
  save: (id: string) => api(`/api/v1/me/saved-jobs/${encodeURIComponent(id)}`, { method: "PUT", body: "{}" }),
  unsave: (id: string) => api(`/api/v1/me/saved-jobs/${encodeURIComponent(id)}`, { method: "DELETE" }),
  alerts: () => api<{ items: { id: string; name: string; query: string; frequency: string; active: boolean }[]; deliveryNote: string }>("/api/v1/me/job-alerts"),
  createAlert: (body: unknown) => api("/api/v1/me/job-alerts", { method: "POST", body: JSON.stringify(body) }),
  deleteAlert: (id: string) => api(`/api/v1/me/job-alerts/${encodeURIComponent(id)}`, { method: "DELETE" }),
  company: (slug: string) => api<{ item: JobDto["organization"]; jobs: JobDto[] }>(`/api/v1/companies/${encodeURIComponent(slug)}`),
};

export const applicationsApi = {
  draft: (jobId: string) =>
    api<{ item: ApplicationDto; existing: boolean }>(`/api/v1/jobs/${encodeURIComponent(jobId)}/application-draft`, { method: "POST", body: "{}" }),
  updateDraft: (id: string, body: unknown) =>
    api<{ item: ApplicationDto }>(`/api/v1/me/applications/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(body) }),
  submit: (id: string, idempotencyKey: string) =>
    api<{ item: ApplicationDto; idempotent: boolean }>(`/api/v1/me/applications/${encodeURIComponent(id)}/submit`, { method: "POST", body: JSON.stringify({ idempotencyKey }) }),
  list: (params: Record<string, string | number | undefined>) =>
    api<{ items: ApplicationDto[]; meta: PageMeta }>(`/api/v1/me/applications${qs(params)}`),
  summary: () => api<{ item: Record<string, unknown> }>("/api/v1/me/applications/summary"),
  analytics: () => api<{ item: Record<string, unknown> & { weekly: { weekStart: string; submitted: number }[] } }>("/api/v1/me/application-analytics"),
  get: (id: string) => api<{ item: ApplicationDto }>(`/api/v1/me/applications/${encodeURIComponent(id)}`),
  timeline: (id: string) =>
    api<{ items: { id: string; fromStatus: string | null; toStatus: string; actorKind: string; candidateNote: string | null; createdAt: string }[] }>(
      `/api/v1/me/applications/${encodeURIComponent(id)}/timeline`),
  withdraw: (id: string) =>
    api<{ item: ApplicationDto }>(`/api/v1/me/applications/${encodeURIComponent(id)}/withdraw`, { method: "POST", body: "{}" }),
  discardDraft: (id: string) => api(`/api/v1/me/applications/${encodeURIComponent(id)}`, { method: "DELETE" }),
  documents: () => api<{ items: DocumentDto[]; portfolioResumeMediaId: string | null }>("/api/v1/me/documents"),
  uploadDocument: async (kind: string, file: File): Promise<{ item: DocumentDto }> => {
    const res = await fetch(`/api/v1/me/documents/${kind}`, {
      method: "POST", credentials: "include",
      headers: { "Content-Type": file.type || "application/octet-stream", "x-file-name": file.name },
      body: file,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { message?: string }).message ?? "Upload failed.");
    return data as { item: DocumentDto };
  },
  deleteDocument: (id: string) => api(`/api/v1/me/documents/${encodeURIComponent(id)}`, { method: "DELETE" }),
  trackExternal: (body: unknown) =>
    api<{ item: ApplicationDto }>("/api/v1/me/external-applications", { method: "POST", body: JSON.stringify(body) }),
  interviews: () => api<{ items: InterviewDto[] }>("/api/v1/me/interviews"),
  reschedule: (id: string, reason: string) =>
    api(`/api/v1/me/interviews/${encodeURIComponent(id)}/reschedule-request`, { method: "POST", body: JSON.stringify({ reason }) }),
  resumeData: () => api<{ item: Record<string, unknown> }>("/api/v1/me/resume-data"),
  options: () => api<{
    evidence: { id: string; shareRevoked: boolean; eligible: boolean; criteriaPassed: number; criteriaTotal: number | null }[];
    projects: { id: string; status: string; title: string }[];
  }>("/api/v1/me/application-options"),
};

export function formatSalary(job: JobDto): string {
  if (!job.salary.visible) return "Salary not disclosed";
  const fmt = (n: number) =>
    job.salary.currency === "INR" && n >= 100000
      ? `₹${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)} LPA`
      : `${job.salary.currency} ${n.toLocaleString()}`;
  if (job.salary.min != null && job.salary.max != null) return `${fmt(job.salary.min)} – ${fmt(job.salary.max)} / ${job.salary.period}`;
  if (job.salary.min != null) return `From ${fmt(job.salary.min)} / ${job.salary.period}`;
  if (job.salary.max != null) return `Up to ${fmt(job.salary.max)} / ${job.salary.period}`;
  return "Salary not disclosed";
}
export const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft", SUBMITTED: "Submitted", UNDER_REVIEW: "Under Review",
  SHORTLISTED: "Shortlisted", INTERVIEW_SCHEDULED: "Interview Scheduled",
  COMPLETED: "Interview Completed", OFFERED: "Offered", HIRED: "Hired",
  REJECTED: "Not Selected", WITHDRAWN: "Withdrawn",
};
