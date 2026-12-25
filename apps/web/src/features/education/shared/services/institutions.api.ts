// B14 Institutions API client — typed against the /api/v1 institutions
// contract (P37 institution workspace + P38 cohort detail). All server
// state goes through the central api() client (cookie session, typed
// ApiError). There is NO sample/mock fallback here: a 401 surfaces as a
// sign-in prompt and any other failure as an error state; the labelled
// demo preview for guests is seeded explicitly by the sync hooks.
//
// Envelope: the contract is { success, data }; older modules return the
// payload bare. unwrap() accepts both so a backend envelope change does
// not break the UI. DTO fields are intentionally permissive (optional +
// index signature): adapters degrade missing aggregates to honest
// empty/zero values instead of crashing, and field-name reconciliation
// with the backend module happens in institutions.adapters.ts.
import { ApiError, api } from "@/lib/api";

export type ApiInstitutionRole =
  | "INSTITUTION_OWNER" | "INSTITUTION_ADMIN" | "ACADEMIC_DIRECTOR"
  | "DEPARTMENT_HEAD" | "PROGRAM_COORDINATOR" | "INSTRUCTOR"
  | "TEACHING_ASSISTANT" | "MENTOR" | "RESEARCH_COORDINATOR"
  | "STUDENT" | "OBSERVER";

export interface Dto { [key: string]: unknown }

export interface InstitutionDto extends Dto {
  id: string; name?: string; slug?: string; shortName?: string;
  type?: string; institutionType?: string; city?: string; country?: string;
  status?: string; verificationStatus?: string; academicYear?: string;
  myRole?: ApiInstitutionRole | string; role?: ApiInstitutionRole | string;
  memberCount?: number; studentCount?: number; cohortCount?: number;
  departmentCount?: number; instructorCount?: number;
  createdAt?: string; updatedAt?: string;
}
export interface MyInstitutionDto extends Dto {
  institution?: InstitutionDto; institutionId?: string; orgId?: string;
  id?: string; name?: string; role?: ApiInstitutionRole | string;
  myRole?: ApiInstitutionRole | string; status?: string;
}
export interface MemberDto extends Dto {
  id: string; userId?: string; name?: string; email?: string;
  role?: ApiInstitutionRole | string; status?: string; scope?: string;
  departmentId?: string | null; cohortId?: string | null;
  user?: { id?: string; name?: string; email?: string };
  joinedAt?: string; createdAt?: string; lastActiveAt?: string;
  progress?: number; completion?: number;
}
export interface InvitationDto extends Dto {
  id: string; email?: string; role?: ApiInstitutionRole | string;
  status?: string; expiresAt?: string; createdAt?: string;
  departmentId?: string | null; cohortId?: string | null;
}
export interface DepartmentDto extends Dto {
  id: string; name?: string; code?: string; headId?: string | null;
  headName?: string; head?: { id?: string; name?: string } | string | null;
  studentCount?: number; students?: number; cohortCount?: number;
  activeCohorts?: number; completion?: number; learningCompletion?: number;
  projectsCompleted?: number; validEvidence?: number; status?: string;
}
export interface ProgramDto extends Dto {
  id: string; name?: string; code?: string; departmentId?: string | null;
  description?: string; durationWeeks?: number; status?: string;
  cohortCount?: number;
}
export interface TermDto extends Dto {
  id: string; name?: string; academicYear?: string; semester?: string | number;
  startsAt?: string; endsAt?: string; startDate?: string; endDate?: string;
  status?: string; isCurrent?: boolean;
}
export interface CohortDto extends Dto {
  id: string; code?: string; name?: string; departmentId?: string | null;
  departmentName?: string; programId?: string | null; programName?: string;
  termId?: string | null; status?: string; capacity?: number;
  enrolled?: number; studentCount?: number; members?: number;
  completion?: number; progress?: number; instructorName?: string;
  leadInstructor?: { id?: string; name?: string } | string | null;
  startsAt?: string; endsAt?: string; startDate?: string; endDate?: string;
  semester?: string | number; academicYear?: string;
  currentWeek?: number; durationWeeks?: number; learningPath?: string;
  activeProjects?: number; myRole?: ApiInstitutionRole | string;
  role?: ApiInstitutionRole | string;
}
export interface CohortMemberDto extends Dto {
  id: string; userId?: string; memberId?: string; name?: string;
  email?: string; role?: ApiInstitutionRole | string; status?: string;
  user?: { id?: string; name?: string; email?: string };
  roll?: string; rollNumber?: string; progress?: number;
  completion?: number; attendance?: number; attendancePercent?: number;
  assignmentsDone?: number; assignments?: number; projects?: number;
  evidence?: number; lastActiveAt?: string; team?: string; teamName?: string;
}
export interface CurriculumItemDto extends Dto {
  id: string; title?: string; name?: string; path?: string;
  learningPathId?: string; cohortId?: string; version?: string;
  status?: string; position?: number; order?: number;
  startsAt?: string; dueDate?: string; endsAt?: string;
  completion?: number; progress?: number; assignedBy?: string;
  modules?: (string | { id?: string; title?: string; name?: string })[];
  description?: string; kind?: string; type?: string;
}
export interface AssignmentDto extends Dto {
  id: string; cohortId?: string; title?: string; description?: string;
  instructions?: string; type?: string; kind?: string; status?: string;
  dueAt?: string; dueDate?: string; maxScore?: number; points?: number;
  submitted?: number; submissionCount?: number; total?: number;
  phase?: string; createdAt?: string; publishedAt?: string;
  mySubmission?: SubmissionDto | null;
}
export interface SubmissionDto extends Dto {
  id: string; assignmentId?: string; studentId?: string; userId?: string;
  studentName?: string; student?: { id?: string; name?: string; email?: string };
  status?: string; submittedAt?: string; createdAt?: string;
  body?: string; content?: string; repoUrl?: string; repo?: string;
  url?: string; grade?: GradeDto | number | null; score?: number;
  feedback?: string; revisionCount?: number;
}
export interface GradeDto extends Dto {
  id: string; submissionId?: string; assignmentId?: string;
  studentId?: string; userId?: string; studentName?: string;
  score?: number; value?: number; maxScore?: number; status?: string;
  released?: boolean; releasedAt?: string | null; feedback?: string;
  updatedAt?: string;
}
export interface GradebookDto extends Dto {
  assignments?: { id: string; title?: string; maxScore?: number }[];
  students?: { id: string; userId?: string; name?: string; email?: string }[];
  rows?: Dto[]; cells?: Dto[]; grades?: GradeDto[];
}
export interface AttendanceSessionDto extends Dto {
  id: string; cohortId?: string; title?: string; date?: string;
  startsAt?: string; status?: string; presentCount?: number;
  totalCount?: number; records?: AttendanceRecordDto[];
}
export interface AttendanceRecordDto extends Dto {
  id?: string; sessionId?: string; studentId?: string; userId?: string;
  memberId?: string; studentName?: string; status?: string;
  present?: boolean; note?: string;
}
export interface CalendarEventDto extends Dto {
  id: string; cohortId?: string; title?: string; description?: string;
  kind?: string; type?: string; startsAt?: string; endsAt?: string;
  date?: string; status?: string;
}
export interface AnnouncementDto extends Dto {
  id: string; cohortId?: string; title?: string; body?: string;
  audience?: string; status?: string; publishedAt?: string;
  scheduledFor?: string; createdAt?: string;
}
export interface DiscussionDto extends Dto {
  id: string; cohortId?: string; authorId?: string; authorName?: string;
  author?: { id?: string; name?: string };
  title?: string; body?: string; tag?: string; replyCount?: number;
  replies?: number; createdAt?: string; conversationId?: string;
}
export interface ResourceDto extends Dto {
  id: string; title?: string; name?: string; url?: string;
  kind?: string; type?: string; description?: string;
  createdAt?: string; createdBy?: string;
}
export interface AuditEntryDto extends Dto {
  id: string; action?: string; actorName?: string; actorId?: string;
  entityType?: string; entityId?: string; detail?: string;
  createdAt?: string; metadata?: unknown;
}
export interface BulkRowResult extends Dto {
  row?: number; line?: number; email?: string; name?: string;
  status?: string; ok?: boolean; valid?: boolean;
  error?: string; errors?: string[]; message?: string;
}
export interface BulkPreviewDto extends Dto {
  rows?: BulkRowResult[]; results?: BulkRowResult[];
  validCount?: number; invalidCount?: number; total?: number;
  previewToken?: string; token?: string;
}
export interface OverviewDto extends Dto {
  kpis?: Dto; stats?: Dto; counts?: Dto;
  attention?: Dto[]; recentActivity?: Dto[]; activity?: unknown;
  outcomes?: Dto; departments?: DepartmentDto[]; cohorts?: CohortDto[];
  announcements?: AnnouncementDto[];
}
export interface AnalyticsDto extends Dto {
  kpis?: Dto; stats?: Dto; activity?: unknown; series?: unknown;
  outcomes?: Dto; distribution?: Dto[]; departments?: DepartmentDto[];
  cohorts?: CohortDto[]; skills?: Dto[]; techCoverage?: Dto[];
  assignmentCompletion?: Dto[]; assessmentPerformance?: Dto[];
  participation?: unknown;
}

// B13 institution research (wired): metadata-only scoped collections.
export interface InstitutionResearchPaperDto {
  id: string; title: string; year?: number | null; venue?: string | null;
  type?: string; oaStatus?: string;
}
export interface InstitutionResearchCollectionDto {
  id: string; title: string; description?: string;
  visibility: "PRIVATE" | "PUBLIC" | string;
  scope: "INSTITUTION" | "DEPARTMENT" | "COHORT" | string;
  departmentId?: string | null; cohortId?: string | null;
  owner?: { id: string; name: string } | null; isDemo?: boolean;
  itemCount: number;
  items: { position: number; paper: InstitutionResearchPaperDto }[];
  createdAt?: string; updatedAt?: string;
}
export interface InstitutionResearchDto {
  available: boolean; hasResearchCapability: boolean;
  canCoordinateResearch: boolean; canManageResearch: boolean;
  collections: InstitutionResearchCollectionDto[];
  endpoints?: { collections: string; papers: string; discover: string };
}
export interface CreateResearchCollectionInput {
  title: string; description?: string;
  visibility?: "PRIVATE" | "PUBLIC";
  scope: "INSTITUTION" | "COHORT";
  organizationId: string; cohortId?: string;
}

const BASE = "/api/v1";
const enc = encodeURIComponent;

export function unwrap<T>(body: unknown): T {
  if (body && typeof body === "object") {
    const b = body as { success?: unknown; data?: unknown; item?: unknown };
    // Contract envelope { success, data } …
    if (b.success === true && "data" in b) return b.data as T;
    // … and the implemented backend shape { item } / { items, meta }.
    if ("item" in b && b.item !== undefined) return b.item as T;
  }
  return body as T;
}

/** Normalise list payloads: bare array, {items}, or a named collection. */
export function asList<T>(body: unknown, ...keys: string[]): T[] {
  const data = unwrap<unknown>(body);
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    for (const key of [...keys, "items", "results", "data"]) {
      if (Array.isArray(obj[key])) return obj[key] as T[];
    }
  }
  return [];
}

async function get<T>(path: string): Promise<T> {
  return unwrap<T>(await api<unknown>(path));
}
async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
  return unwrap<T>(await api<unknown>(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  }));
}
async function getList<T>(path: string, ...keys: string[]): Promise<T[]> {
  return asList<T>(await api<unknown>(path), ...keys);
}

const org = (orgId: string) => `${BASE}/institutions/${enc(orgId)}`;
const cohort = (cohortId: string) => `${BASE}/cohorts/${enc(cohortId)}`;

export const institutionsApi = {
  // Institution lifecycle + membership of the signed-in user
  createInstitution: (input: Dto) => send<InstitutionDto>("POST", `${BASE}/institutions`, input),
  myInstitutions: () => getList<MyInstitutionDto>(`${BASE}/users/me/institutions`, "institutions", "memberships"),
  institution: (orgId: string) => get<InstitutionDto>(org(orgId)),
  updateInstitution: (orgId: string, patch: Dto) => send<InstitutionDto>("PATCH", org(orgId), patch),
  requestVerification: (orgId: string, input: Dto = {}) =>
    send<Dto>("POST", `${org(orgId)}/verification-request`, input),
  verification: (orgId: string) => get<Dto>(`${org(orgId)}/verification`),

  // Members + invitations
  members: (orgId: string) => getList<MemberDto>(`${org(orgId)}/members`, "members"),
  updateMember: (orgId: string, memberId: string, patch: Dto) =>
    send<MemberDto>("PATCH", `${org(orgId)}/members/${enc(memberId)}`, patch),
  removeMember: (orgId: string, memberId: string) =>
    send<Dto>("DELETE", `${org(orgId)}/members/${enc(memberId)}`),
  invitations: (orgId: string) => getList<InvitationDto>(`${org(orgId)}/invitations`, "invitations"),
  invite: (orgId: string, input: Dto) =>
    send<InvitationDto>("POST", `${org(orgId)}/invitations`, input),
  acceptInvitation: (token: string) =>
    send<Dto>("POST", `${BASE}/institution-invitations/${enc(token)}/accept`, {}),
  bulkPreview: (orgId: string, input: Dto) =>
    send<BulkPreviewDto>("POST", `${org(orgId)}/bulk-enrollment/preview`, input),
  bulkCommit: (orgId: string, input: Dto) =>
    send<BulkPreviewDto>("POST", `${org(orgId)}/bulk-enrollment/commit`, input),

  // Academic structure
  departments: (orgId: string) => getList<DepartmentDto>(`${org(orgId)}/departments`, "departments"),
  createDepartment: (orgId: string, input: Dto) =>
    send<DepartmentDto>("POST", `${org(orgId)}/departments`, input),
  updateDepartment: (orgId: string, id: string, patch: Dto) =>
    send<DepartmentDto>("PATCH", `${org(orgId)}/departments/${enc(id)}`, patch),
  deleteDepartment: (orgId: string, id: string) =>
    send<Dto>("DELETE", `${org(orgId)}/departments/${enc(id)}`),
  programs: (orgId: string) => getList<ProgramDto>(`${org(orgId)}/programs`, "programs"),
  createProgram: (orgId: string, input: Dto) =>
    send<ProgramDto>("POST", `${org(orgId)}/programs`, input),
  updateProgram: (orgId: string, id: string, patch: Dto) =>
    send<ProgramDto>("PATCH", `${org(orgId)}/programs/${enc(id)}`, patch),
  deleteProgram: (orgId: string, id: string) =>
    send<Dto>("DELETE", `${org(orgId)}/programs/${enc(id)}`),
  terms: (orgId: string) => getList<TermDto>(`${org(orgId)}/terms`, "terms"),
  createTerm: (orgId: string, input: Dto) =>
    send<TermDto>("POST", `${org(orgId)}/terms`, input),
  updateTerm: (orgId: string, id: string, patch: Dto) =>
    send<TermDto>("PATCH", `${org(orgId)}/terms/${enc(id)}`, patch),
  deleteTerm: (orgId: string, id: string) =>
    send<Dto>("DELETE", `${org(orgId)}/terms/${enc(id)}`),

  // Cohorts (institution-scoped)
  cohorts: (orgId: string) => getList<CohortDto>(`${org(orgId)}/cohorts`, "cohorts"),
  createCohort: (orgId: string, input: Dto) =>
    send<CohortDto>("POST", `${org(orgId)}/cohorts`, input),
  cohortDetail: (orgId: string, cohortId: string) =>
    get<CohortDto>(`${org(orgId)}/cohorts/${enc(cohortId)}`),
  updateCohort: (orgId: string, cohortId: string, patch: Dto) =>
    send<CohortDto>("PATCH", `${org(orgId)}/cohorts/${enc(cohortId)}`, patch),
  archiveCohort: (orgId: string, cohortId: string) =>
    send<CohortDto>("POST", `${org(orgId)}/cohorts/${enc(cohortId)}/archive`, {}),
  transitionCohort: (orgId: string, cohortId: string, input: Dto) =>
    send<CohortDto>("POST", `${org(orgId)}/cohorts/${enc(cohortId)}/transition`, input),

  // Cohort members / curriculum / progress
  cohortMembers: (cohortId: string) =>
    getList<CohortMemberDto>(`${cohort(cohortId)}/members`, "members"),
  addCohortMember: (cohortId: string, input: Dto) =>
    send<CohortMemberDto>("POST", `${cohort(cohortId)}/members`, input),
  updateCohortMember: (cohortId: string, memberId: string, patch: Dto) =>
    send<CohortMemberDto>("PATCH", `${cohort(cohortId)}/members/${enc(memberId)}`, patch),
  removeCohortMember: (cohortId: string, memberId: string) =>
    send<Dto>("DELETE", `${cohort(cohortId)}/members/${enc(memberId)}`),
  curriculum: (cohortId: string) =>
    getList<CurriculumItemDto>(`${cohort(cohortId)}/curriculum`, "curriculum", "items"),
  addCurriculum: (cohortId: string, input: Dto) =>
    send<CurriculumItemDto>("POST", `${cohort(cohortId)}/curriculum`, input),
  updateCurriculum: (cohortId: string, id: string, patch: Dto) =>
    send<CurriculumItemDto>("PATCH", `${cohort(cohortId)}/curriculum/${enc(id)}`, patch),
  deleteCurriculum: (cohortId: string, id: string) =>
    send<Dto>("DELETE", `${cohort(cohortId)}/curriculum/${enc(id)}`),
  cohortProgress: (cohortId: string) => get<Dto>(`${cohort(cohortId)}/progress`),
  myAcademicProgress: () => get<Dto>(`${BASE}/users/me/academic-progress`),

  // Assignments / submissions / grades
  assignments: (cohortId: string) =>
    getList<AssignmentDto>(`${cohort(cohortId)}/assignments`, "assignments"),
  createAssignment: (cohortId: string, input: Dto) =>
    send<AssignmentDto>("POST", `${cohort(cohortId)}/assignments`, input),
  assignment: (id: string) => get<AssignmentDto>(`${BASE}/academic-assignments/${enc(id)}`),
  updateAssignment: (id: string, patch: Dto) =>
    send<AssignmentDto>("PATCH", `${BASE}/academic-assignments/${enc(id)}`, patch),
  publishAssignment: (id: string) =>
    send<AssignmentDto>("POST", `${BASE}/academic-assignments/${enc(id)}/publish`, {}),
  closeAssignment: (id: string) =>
    send<AssignmentDto>("POST", `${BASE}/academic-assignments/${enc(id)}/close`, {}),
  submissions: (assignmentId: string) =>
    getList<SubmissionDto>(`${BASE}/academic-assignments/${enc(assignmentId)}/submissions`, "submissions"),
  submitAssignment: (assignmentId: string, input: Dto) =>
    send<SubmissionDto>("POST", `${BASE}/academic-assignments/${enc(assignmentId)}/submissions`, input),
  submission: (id: string) => get<SubmissionDto>(`${BASE}/academic-submissions/${enc(id)}`),
  reviseSubmission: (id: string, input: Dto) =>
    send<SubmissionDto>("POST", `${BASE}/academic-submissions/${enc(id)}/revisions`, input),
  gradebook: (cohortId: string) => get<GradebookDto>(`${cohort(cohortId)}/gradebook`),
  gradeSubmission: (submissionId: string, input: Dto) =>
    send<GradeDto>("PUT", `${BASE}/academic-submissions/${enc(submissionId)}/grade`, input),
  releaseGrade: (gradeId: string) =>
    send<GradeDto>("POST", `${BASE}/academic-grades/${enc(gradeId)}/release`, {}),
  reviseGrade: (gradeId: string, input: Dto) =>
    send<GradeDto>("POST", `${BASE}/academic-grades/${enc(gradeId)}/revise`, input),
  gradeHistory: async (gradeId: string): Promise<Dto[]> => {
    const data = await get<Dto>(`${BASE}/academic-grades/${enc(gradeId)}/history`);
    if (Array.isArray(data)) return data as Dto[];
    return Array.isArray(data?.revisions) ? (data.revisions as Dto[]) : [];
  },

  // Attendance
  attendanceSessions: (cohortId: string) =>
    getList<AttendanceSessionDto>(`${cohort(cohortId)}/attendance/sessions`, "sessions"),
  createAttendanceSession: (cohortId: string, input: Dto) =>
    send<AttendanceSessionDto>("POST", `${cohort(cohortId)}/attendance/sessions`, input),
  putAttendanceRecords: (sessionId: string, input: Dto) =>
    send<Dto>("PUT", `${BASE}/attendance-sessions/${enc(sessionId)}/records`, input),
  attendance: (cohortId: string) => get<Dto>(`${cohort(cohortId)}/attendance`),

  // Calendar / announcements / discussions / resources
  calendar: (cohortId: string) =>
    getList<CalendarEventDto>(`${cohort(cohortId)}/calendar`, "events", "calendar"),
  cohortEvents: (cohortId: string) =>
    getList<CalendarEventDto>(`${cohort(cohortId)}/events`, "events"),
  createEvent: (cohortId: string, input: Dto) =>
    send<CalendarEventDto>("POST", `${cohort(cohortId)}/events`, input),
  updateEvent: (cohortId: string, id: string, patch: Dto) =>
    send<CalendarEventDto>("PATCH", `${cohort(cohortId)}/events/${enc(id)}`, patch),
  deleteEvent: (cohortId: string, id: string) =>
    send<Dto>("DELETE", `${cohort(cohortId)}/events/${enc(id)}`),
  announcements: (cohortId: string) =>
    getList<AnnouncementDto>(`${cohort(cohortId)}/announcements`, "announcements"),
  createAnnouncement: (cohortId: string, input: Dto) =>
    send<AnnouncementDto>("POST", `${cohort(cohortId)}/announcements`, input),
  updateAnnouncement: (cohortId: string, id: string, patch: Dto) =>
    send<AnnouncementDto>("PATCH", `${cohort(cohortId)}/announcements/${enc(id)}`, patch),
  deleteAnnouncement: (cohortId: string, id: string) =>
    send<Dto>("DELETE", `${cohort(cohortId)}/announcements/${enc(id)}`),
  discussions: (cohortId: string) =>
    getList<DiscussionDto>(`${cohort(cohortId)}/discussions`, "discussions", "threads"),
  createDiscussion: (cohortId: string, input: Dto) =>
    send<DiscussionDto>("POST", `${cohort(cohortId)}/discussions`, input),
  institutionResources: (orgId: string) =>
    getList<ResourceDto>(`${org(orgId)}/resources`, "resources"),
  createInstitutionResource: (orgId: string, input: Dto) =>
    send<ResourceDto>("POST", `${org(orgId)}/resources`, input),
  deleteInstitutionResource: (orgId: string, id: string) =>
    send<Dto>("DELETE", `${org(orgId)}/resources/${enc(id)}`),
  cohortResources: (cohortId: string) =>
    getList<ResourceDto>(`${cohort(cohortId)}/resources`, "resources"),
  createCohortResource: (cohortId: string, input: Dto) =>
    send<ResourceDto>("POST", `${cohort(cohortId)}/resources`, input),
  deleteCohortResource: (cohortId: string, id: string) =>
    send<Dto>("DELETE", `${cohort(cohortId)}/resources/${enc(id)}`),

  // B13 research (wired): scoped collections, metadata only. Signed-in
  // users never see sample research data; guests keep the demo preview.
  research: (orgId: string) => get<InstitutionResearchDto>(`${org(orgId)}/research`),
  createResearchCollection: (input: CreateResearchCollectionInput) =>
    send<InstitutionResearchCollectionDto>("POST", `${BASE}/research/collections`, input),
  institutionEvents: (orgId: string) =>
    getList<CalendarEventDto>(`${org(orgId)}/events`, "events"),
  createInstitutionEvent: (orgId: string, input: Dto) =>
    send<CalendarEventDto>("POST", `${org(orgId)}/events`, input),
  cohortConversation: (cohortId: string, input: Dto = {}) =>
    send<Dto>("POST", `${cohort(cohortId)}/conversation`, input),

  // Completion / overview / analytics / reports / settings / audit / roles
  completionEligibility: (cohortId: string) =>
    get<Dto>(`${cohort(cohortId)}/completion/eligibility`),
  issueCompletion: (cohortId: string, input: Dto = {}) =>
    send<Dto>("POST", `${cohort(cohortId)}/completion/issue`, input),
  overview: (orgId: string) => get<OverviewDto>(`${org(orgId)}/overview`),
  institutionAnalytics: (orgId: string) => get<AnalyticsDto>(`${org(orgId)}/analytics`),
  cohortAnalytics: (cohortId: string) => get<AnalyticsDto>(`${cohort(cohortId)}/analytics`),
  settings: (orgId: string) => get<Dto>(`${org(orgId)}/settings`),
  updateSettings: (orgId: string, patch: Dto) =>
    send<Dto>("PATCH", `${org(orgId)}/settings`, patch),
  audit: (orgId: string) => getList<AuditEntryDto>(`${org(orgId)}/audit`, "audit", "entries", "logs"),
  roles: (orgId: string) => get<Dto>(`${org(orgId)}/roles`),
};

/** Report export is a file download (CSV) or JSON payload — fetch raw. */
export async function downloadReport(
  orgId: string,
  kind: string,
  format: "csv" | "json",
  cohortId?: string,
): Promise<void> {
  const path = `${org(orgId)}/reports/${enc(kind)}?format=${format}${cohortId ? `&cohortId=${enc(cohortId)}` : ""}`;
  let res: Response;
  try {
    res = await fetch(path, { credentials: "include" });
  } catch {
    throw new ApiError({ code: "NETWORK_ERROR", status: 0, message: "Could not reach the server. Check your connection and retry." });
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
    throw new ApiError({
      code: typeof body.error === "string" ? body.error : `HTTP_${res.status}`,
      status: res.status,
      message: typeof body.message === "string" ? body.message : `Report export failed (${res.status}).`,
    });
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `institution-${kind}-report.${format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
