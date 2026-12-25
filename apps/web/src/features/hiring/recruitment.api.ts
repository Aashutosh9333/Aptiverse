import { api } from "@/lib/api";

// B06 recruitment API client (P23/P24/P25). Server state lives in TanStack
// Query; no sample fallback anywhere. Guests get a sign-in state, members
// without an organization get a real create-organization empty state.

export interface OrgDto {
  id: string; slug: string; name: string; description: string;
  industry: string; sizeLabel: string; headquarters: string;
  websiteUrl: string | null; verification: string; verified: boolean;
  isDemo: boolean; demoLabel: string | null; role: string; status?: string;
  permissions?: { permission: string; grant: string }[];
}
export interface JobDto {
  id: string; slug: string; title: string; category: string;
  department?: string; description: string; responsibilities: string[];
  requirements: string[]; benefits: string[]; employmentType: string;
  workplaceType: string; location: string;
  experience: { minYears: number; maxYears: number | null };
  salary: { min: number | null; max: number | null; currency: string; period: string; visible: boolean };
  status: string; availability: string; positions: number;
  publishedAt: string | null; deadlineAt: string | null;
  isDemo: boolean; demoLabel: string | null; version?: number;
  organization: { id: string; name: string; slug: string; isDemo: boolean };
  skills: { required: string[]; preferred: string[] };
  applicationCount?: number; awaitingReview?: number; hiredCount?: number;
  screeningQuestions?: {
    id: string; prompt: string; type: string; required: boolean;
    options: string[] | null; position: number; version?: number;
  }[];
}
export interface CandidateSummary {
  id: string; status: string; stageKey: string; stageLabel: string;
  candidateName: string; email: string | null; submittedAt: string | null;
  stageEnteredAt: string | null; version: number;
  assignedTo: { id: string; name: string } | null;
  tags: { id: string; name: string; color: string }[];
  evidenceCount: number; documentCount: number; href: string;
  jobId?: string; jobTitle?: string;
}
export interface Metrics {
  range: string; activeJobs: number; draftJobs: number; totalJobs: number;
  totalApplications: number; awaitingReview: number; shortlisted: number;
  interviewsScheduled: number; activeOffers: number; hired: number;
  rejected: number; withdrawn: number;
  rejectionRate: { numerator: number; denominator: number; percent: number | null };
  offerAcceptance: { numerator: number; denominator: number; percent: number | null };
  medianTimeToHireDays: number | null;
  stageCounts: { stageKey: string; label: string; count: number }[];
  conversions: {
    stageKey: string; label: string; reached: number;
    fromPrevious: { numerator: number; denominator: number; percent: number | null } | null;
  }[];
  weekly: { weekStart: string; submitted: number }[];
  definitions: Record<string, string>;
  evaluations: { draft: number; submitted: number };
  interviewFeedback: { draft: number; submitted: number };
}
export interface InterviewDto {
  id: string; applicationId: string; jobId: string | null; title: string;
  kind: string; scheduledAt: string; timezone: string;
  durationMinutes: number; type: string; location: string | null;
  meetingUrl: string | null; instructions: string | null; status: string;
  candidateName?: string; job?: { id: string; title: string } | null;
  participants: { id: string; userId: string; name: string; role: string; status: string }[];
}
export interface OfferDto {
  id: string; applicationId: string; jobId: string; status: string;
  currentRevision: number; sentAt: string | null; expiresAt: string | null;
  candidateName?: string; jobTitle?: string; organizationName?: string;
  current: {
    revisionNumber: number; title: string; employmentType: string;
    location: string; compensationAmount: number; currency: string;
    compensationPeriod: string; startDate: string | null; terms: string;
  } | null;
  revisions: { revisionNumber: number; status: string; createdAt: string }[];
  note: string;
}
export interface MemberDto {
  id: string; userId: string; name: string; email: string | null;
  role: string; status: string; createdAt: string;
}

const qs = (params: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};
const post = (path: string, body: unknown) =>
  api(path, { method: "POST", body: JSON.stringify(body) });
const patch = (path: string, body: unknown) =>
  api(path, { method: "PATCH", body: JSON.stringify(body) });

export const recruitmentApi = {
  myOrganizations: () => api<{ items: OrgDto[] }>("/api/v1/me/organizations"),
  createOrganization: (body: unknown) =>
    post("/api/v1/organizations", body) as Promise<{ item: OrgDto }>,
  organization: (orgId: string) =>
    api<{ item: OrgDto; members: MemberDto[]; permissions: { permission: string; grant: string }[] }>(
      `/api/v1/organizations/${orgId}`),
  updateOrganization: (orgId: string, body: unknown) =>
    patch(`/api/v1/organizations/${orgId}`, body) as Promise<{ item: OrgDto }>,
  verificationRequest: (orgId: string) =>
    post(`/api/v1/organizations/${orgId}/verification-request`, {}),
  dashboard: (orgId: string, range = "30d") =>
    api<{ item: {
      role: string; metrics: Metrics | null; jobs: JobDto[];
      recentApplications: CandidateSummary[];
      upcomingInterviews: (InterviewDto & { jobTitle?: string })[];
      activity: { id: string; action: string; entityType: string; createdAt: string }[];
    } }>(`/api/v1/organizations/${orgId}/dashboard${qs({ range })}`),
  analytics: (orgId: string, range = "30d", jobId?: string) =>
    api<{ item: Metrics }>(`/api/v1/organizations/${orgId}/analytics${qs({ range, jobId })}`),
  jobs: (orgId: string, params: Record<string, string | number | undefined> = {}) =>
    api<{ items: JobDto[]; meta: { total: number } }>(
      `/api/v1/organizations/${orgId}/jobs${qs({ limit: 50, ...params })}`),
  createJob: (orgId: string, body: unknown) =>
    post(`/api/v1/organizations/${orgId}/jobs`, body) as Promise<{ item: JobDto }>,
  updateJob: (jobId: string, body: unknown) =>
    patch(`/api/v1/jobs/${jobId}`, body) as Promise<{ item: JobDto }>,
  jobPublication: (jobId: string, action: string) =>
    post(`/api/v1/jobs/${jobId}/publication`, { action }) as Promise<{ item: JobDto }>,
  duplicateJob: (jobId: string) =>
    post(`/api/v1/jobs/${jobId}/duplicate`, {}) as Promise<{ item: JobDto }>,
  jobPreview: (jobId: string) =>
    api<{ item: JobDto & { hiringTeamCount: number; applicationCount: number; previewNote: string } }>(
      `/api/v1/jobs/${jobId}/preview`),
  addScreeningQuestion: (jobId: string, body: unknown) =>
    post(`/api/v1/jobs/${jobId}/screening-questions`, body),
  members: (orgId: string) =>
    api<{ items: MemberDto[] }>(`/api/v1/organizations/${orgId}/members`),
  updateMember: (orgId: string, memberId: string, body: unknown) =>
    patch(`/api/v1/organizations/${orgId}/members/${memberId}`, body),
  removeMember: (orgId: string, memberId: string) =>
    api(`/api/v1/organizations/${orgId}/members/${memberId}`, { method: "DELETE" }),
  transferOwnership: (orgId: string, memberId: string) =>
    post(`/api/v1/organizations/${orgId}/transfer-ownership`, { memberId }),
  invitations: (orgId: string) =>
    api<{ items: { id: string; email: string; role: string; status: string; expiresAt: string }[] }>(
      `/api/v1/organizations/${orgId}/invitations`),
  invite: (orgId: string, body: unknown) =>
    post(`/api/v1/organizations/${orgId}/invitations`, body) as Promise<{
      item: { id: string; email: string; role: string };
      inviteLink: string; deliveryNote: string;
    }>,
  revokeInvitation: (orgId: string, invitationId: string) =>
    api(`/api/v1/organizations/${orgId}/invitations/${invitationId}`, { method: "DELETE" }),
  acceptInvitation: (token: string) =>
    post("/api/v1/invitations/accept", { token }) as Promise<{
      item: { organizationId: string; organizationName: string; role: string };
    }>,
  pipeline: (orgId: string, jobId: string, params: Record<string, string | number | undefined> = {}) =>
    api<{ item: {
      job: { id: string; title: string; status: string; positions: number };
      role: string;
      columns: {
        stage: { id: string; key: string; label: string; kind: string; candidateLabel: string };
        total: number; candidates: CandidateSummary[];
      }[];
      skillFilterNote: string | null;
    } }>(`/api/v1/organizations/${orgId}/jobs/${jobId}/pipeline${qs(params)}`),
  candidates: (orgId: string, jobId: string, params: Record<string, string | number | undefined> = {}) =>
    api<{ items: CandidateSummary[]; meta: { total: number; page: number; pageCount: number } }>(
      `/api/v1/organizations/${orgId}/jobs/${jobId}/candidates${qs(params)}`),
  bulk: (orgId: string, jobId: string, body: unknown) =>
    post(`/api/v1/organizations/${orgId}/jobs/${jobId}/candidates/bulk`, body) as Promise<{
      item: { action: string; requested: number; succeeded: number; failed: number; results: { applicationId: string; ok: boolean; error?: string }[] };
    }>,
  exportCandidates: async (orgId: string, jobId: string, applicationIds: string[]) => {
    const res = await fetch(`/api/v1/organizations/${orgId}/jobs/${jobId}/candidates/export`, {
      method: "POST", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ applicationIds }),
    });
    if (!res.ok) throw new Error("Export failed.");
    return res.text();
  },
  candidate: (orgId: string, applicationId: string) =>
    api<{ item: Record<string, unknown> & CandidateSummary }>(
      `/api/v1/organizations/${orgId}/applications/${applicationId}`),
  move: (orgId: string, applicationId: string, body: unknown) =>
    post(`/api/v1/organizations/${orgId}/applications/${applicationId}/move`, body) as Promise<{
      item: CandidateSummary & { jobId?: string };
    }>,
  decision: (orgId: string, applicationId: string, body: unknown) =>
    post(`/api/v1/organizations/${orgId}/applications/${applicationId}/decision`, body),
  assign: (orgId: string, applicationId: string, userId: string | null) =>
    post(`/api/v1/organizations/${orgId}/applications/${applicationId}/assign`, { userId }),
  notes: (orgId: string, applicationId: string) =>
    api<{ items: { id: string; body: string; visibility: string; createdAt: string; author: { name: string } }[] }>(
      `/api/v1/organizations/${orgId}/applications/${applicationId}/notes`),
  addNote: (orgId: string, applicationId: string, body: unknown) =>
    post(`/api/v1/organizations/${orgId}/applications/${applicationId}/notes`, body),
  deleteNote: (orgId: string, noteId: string) =>
    api(`/api/v1/organizations/${orgId}/notes/${noteId}`, { method: "DELETE" }),
  tags: (orgId: string) =>
    api<{ items: { id: string; name: string; color: string; applicationCount: number }[] }>(
      `/api/v1/organizations/${orgId}/tags`),
  createTag: (orgId: string, name: string) =>
    post(`/api/v1/organizations/${orgId}/tags`, { name }) as Promise<{ item: { id: string; name: string } }>,
  tagCandidate: (orgId: string, applicationId: string, tagId: string) =>
    post(`/api/v1/organizations/${orgId}/applications/${applicationId}/tags`, { tagId }),
  untagCandidate: (orgId: string, applicationId: string, tagId: string) =>
    api(`/api/v1/organizations/${orgId}/applications/${applicationId}/tags/${tagId}`, { method: "DELETE" }),
  addTagByName: async (orgId: string, applicationId: string, name: string) => {
    const existing = await recruitmentApi.tags(orgId);
    const found = existing.items.find(
      (t) => t.name.toLowerCase() === name.trim().toLowerCase());
    const tagId = found?.id ?? (await recruitmentApi.createTag(orgId, name.trim())).item.id;
    return recruitmentApi.tagCandidate(orgId, applicationId, tagId);
  },
  criteria: (orgId: string, jobId: string) =>
    api<{ items: { id: string; name: string; description: string; weight: number; maxScore: number }[] }>(
      `/api/v1/organizations/${orgId}/jobs/${jobId}/evaluation-criteria`),
  evaluations: (orgId: string, applicationId: string) =>
    api<{ items: Record<string, unknown>[] }>(
      `/api/v1/organizations/${orgId}/applications/${applicationId}/evaluations`),
  saveEvaluation: (orgId: string, applicationId: string, body: unknown) =>
    post(`/api/v1/organizations/${orgId}/applications/${applicationId}/evaluations`, body) as Promise<{
      item: { id: string; status: string };
    }>,
  submitEvaluation: (orgId: string, evaluationId: string) =>
    post(`/api/v1/organizations/${orgId}/evaluations/${evaluationId}/submit`, {}),
  orgEvaluations: (orgId: string) =>
    api<{ items: Record<string, unknown>[] }>(`/api/v1/organizations/${orgId}/evaluations`),
  team: (orgId: string, jobId: string) =>
    api<{ items: {
      id: string; userId: string; name: string; teamRole: string;
      organizationRole: string | null; canViewDocuments: boolean;
      workload: { assignedCandidates: number; submittedEvaluations: number; upcomingInterviews: number };
    }[] }>(`/api/v1/organizations/${orgId}/jobs/${jobId}/team`),
  addTeamMember: (orgId: string, jobId: string, body: unknown) =>
    post(`/api/v1/organizations/${orgId}/jobs/${jobId}/team`, body),
  removeTeamMember: (orgId: string, jobId: string, teamMemberId: string) =>
    api(`/api/v1/organizations/${orgId}/jobs/${jobId}/team/${teamMemberId}`, { method: "DELETE" }),
  interviews: (orgId: string, jobId?: string) =>
    api<{ items: InterviewDto[] }>(
      jobId
        ? `/api/v1/organizations/${orgId}/jobs/${jobId}/interviews`
        : `/api/v1/organizations/${orgId}/interviews?upcoming=true`),
  scheduleInterview: (orgId: string, applicationId: string, body: unknown) =>
    post(`/api/v1/organizations/${orgId}/applications/${applicationId}/interviews`, body) as Promise<{ item: InterviewDto }>,
  updateInterview: (orgId: string, interviewId: string, body: unknown) =>
    patch(`/api/v1/organizations/${orgId}/interviews/${interviewId}`, body),
  interviewAction: (orgId: string, interviewId: string, action: string) =>
    post(`/api/v1/organizations/${orgId}/interviews/${interviewId}/action`, { action }),
  interviewFeedback: (orgId: string, interviewId: string) =>
    api<{ items: Record<string, unknown>[] }>(
      `/api/v1/organizations/${orgId}/interviews/${interviewId}/feedback`),
  saveFeedback: (orgId: string, interviewId: string, body: unknown) =>
    post(`/api/v1/organizations/${orgId}/interviews/${interviewId}/feedback`, body) as Promise<{
      item: { id: string; status: string };
    }>,
  submitFeedback: (orgId: string, feedbackId: string) =>
    post(`/api/v1/organizations/${orgId}/interview-feedback/${feedbackId}/submit`, {}),
  offers: (orgId: string, jobId?: string) =>
    api<{ items: OfferDto[] }>(
      jobId
        ? `/api/v1/organizations/${orgId}/jobs/${jobId}/offers`
        : `/api/v1/organizations/${orgId}/offers`),
  createOffer: (orgId: string, applicationId: string, body: unknown) =>
    post(`/api/v1/organizations/${orgId}/applications/${applicationId}/offers`, body) as Promise<{ item: OfferDto }>,
  updateOffer: (orgId: string, offerId: string, body: unknown) =>
    patch(`/api/v1/organizations/${orgId}/offers/${offerId}`, body) as Promise<{ item: OfferDto }>,
  offerAction: (orgId: string, offerId: string, action: string) =>
    post(`/api/v1/organizations/${orgId}/offers/${offerId}/action`, { action, confirm: true }) as Promise<{ item: OfferDto }>,
  confirmHiring: (orgId: string, applicationId: string) =>
    post(`/api/v1/organizations/${orgId}/applications/${applicationId}/confirm-hiring`, { confirm: true }),
  documentLink: async (documentId: string, preview = false) => {
    const res = await (post(`/api/v1/me/documents/${documentId}/download-link`, {}) as Promise<{
      item: { url: string; expiresInSeconds: number };
    }>);
    return {
      ...res,
      item: {
        ...res.item,
        url: preview ? `${res.item.url}&preview=1` : res.item.url,
      },
    };
  },
  myOffers: () => api<{ items: OfferDto[] }>("/api/v1/me/offers"),
  respondOffer: (offerId: string, action: "accept" | "decline") =>
    post(`/api/v1/me/offers/${offerId}/${action}`, { confirm: true }) as Promise<{ item: OfferDto }>,
  myInformationRequests: () =>
    api<{ items: {
      id: string; message: string; status: string; response: string | null;
      createdAt: string;
      application: { id: string; job: { title: string; organization: { name: string } } | null };
    }[] }>("/api/v1/me/information-requests"),
  respondInformation: (requestId: string, response: string) =>
    post(`/api/v1/me/information-requests/${requestId}/respond`, { response }),
  activity: (orgId: string) =>
    api<{ items: { id: string; action: string; entityType: string; createdAt: string }[] }>(
      `/api/v1/organizations/${orgId}/activity`),
};

export const STAGE_LABELS: Record<string, string> = {
  applied: "Applied", screening: "Screening", shortlisted: "Shortlisted",
  technical_assessment: "Technical Assessment",
  technical_interview: "Technical Interview", hr_interview: "HR Interview",
  offer: "Offer", hired: "Hired", rejected: "Rejected", withdrawn: "Withdrawn",
};
export function formatMoney(amount: number, currency: string, period: string) {
  const value = currency === "INR" && amount >= 100000
    ? `₹${(amount / 100000).toFixed(amount % 100000 === 0 ? 0 : 1)} LPA`
    : `${currency} ${amount.toLocaleString()}`;
  return period === "year" ? value : `${value} / ${period}`;
}
