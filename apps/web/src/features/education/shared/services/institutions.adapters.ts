// Adapters: B14 API DTOs -> the existing approved-design view models
// (P37 institution.types / P38 cohort.types). Components keep rendering
// the same shapes; only the data source changes. Defensive about
// optional aggregate fields so a backend rename degrades to an honest
// empty/zero state instead of crashing the page.
import type { InstitutionRoleId } from "../types/education.types";
import type {
  ActivityItem, Announcement as InstAnnouncement, AttentionItem, Cohort,
  CurriculumAssignment, Department, Institution, Instructor, Member,
  SkillCoverage, Student as InstStudent,
} from "../../institution-workspace/types/institution.types";
import type {
  Announcement as CohortAnnouncement, Assignment, CohortEvent, CohortInfo,
  DiscussionPost, Phase, Student as CohortStudent, Submission,
  TeachingMember,
} from "../../cohort-detail/types/cohort.types";
import type {
  AnalyticsDto, AnnouncementDto, AssignmentDto, CalendarEventDto,
  CohortDto, CohortMemberDto, CurriculumItemDto, DepartmentDto,
  DiscussionDto, Dto, GradebookDto, InstitutionDto, MemberDto,
  OverviewDto, SubmissionDto,
} from "./institutions.api";

// ---- role mapping: API (11) <-> existing InstitutionRoleId (11) ----
// ACADEMIC_DIRECTOR and PROGRAM_COORDINATOR both land on the UI's
// academic-coordinator (the exact API role is kept alongside in the
// store as myApiRole / member apiRole). MENTOR maps to the UI's
// engineering-reviewer (assigned-submission scope) and OBSERVER to
// auditor (read-only). Reverse: academic-coordinator invites as
// PROGRAM_COORDINATOR; placement-coordinator and engineering-reviewer
// invite as MENTOR (no closer API role exists).
export const API_ROLE_TO_UI: Record<string, InstitutionRoleId> = {
  INSTITUTION_OWNER: "owner",
  INSTITUTION_ADMIN: "administrator",
  ACADEMIC_DIRECTOR: "academic-coordinator",
  DEPARTMENT_HEAD: "department-head",
  PROGRAM_COORDINATOR: "academic-coordinator",
  INSTRUCTOR: "instructor",
  TEACHING_ASSISTANT: "teaching-assistant",
  MENTOR: "engineering-reviewer",
  RESEARCH_COORDINATOR: "research-coordinator",
  STUDENT: "student",
  OBSERVER: "auditor",
};
export const UI_ROLE_TO_API: Record<InstitutionRoleId, string> = {
  owner: "INSTITUTION_OWNER",
  administrator: "INSTITUTION_ADMIN",
  "department-head": "DEPARTMENT_HEAD",
  instructor: "INSTRUCTOR",
  "teaching-assistant": "TEACHING_ASSISTANT",
  "academic-coordinator": "PROGRAM_COORDINATOR",
  "placement-coordinator": "MENTOR",
  "research-coordinator": "RESEARCH_COORDINATOR",
  "engineering-reviewer": "MENTOR",
  student: "STUDENT",
  auditor: "OBSERVER",
};
export const toUiRole = (apiRole?: string | null): InstitutionRoleId =>
  (apiRole && API_ROLE_TO_UI[apiRole]) || "student";
export const isStaffApiRole = (apiRole?: string | null): boolean =>
  Boolean(apiRole) && apiRole !== "STUDENT" && apiRole !== "OBSERVER";
export const TEACHING_API_ROLES = [
  "INSTRUCTOR", "TEACHING_ASSISTANT", "MENTOR", "DEPARTMENT_HEAD",
  "PROGRAM_COORDINATOR", "ACADEMIC_DIRECTOR",
];

// ---- small helpers ----
export const num = (v: unknown, fallback = 0): number =>
  typeof v === "number" && Number.isFinite(v) ? v
    : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v)
    : fallback;
export const str = (v: unknown, fallback = ""): string =>
  typeof v === "string" && v ? v : fallback;
export function fmtDate(v?: string | null): string {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v
    : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
export function timeAgo(iso?: string | null): string {
  if (!iso) return "—";
  const mins = Math.max(0, (Date.now() - new Date(iso).getTime()) / 60000);
  if (!Number.isFinite(mins)) return fmtDate(iso);
  if (mins < 1) return "just now";
  if (mins < 60) return `${Math.round(mins)}m ago`;
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
  if (mins < 10080) return `${Math.round(mins / 1440)}d ago`;
  return fmtDate(iso);
}
const titleCase = (s: string) =>
  s.toLowerCase().replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
export const statusLabel = (s?: string | null, fallback = "Active"): string =>
  s ? titleCase(s) : fallback;

function personName(dto: Dto): string {
  const user = dto.user as { name?: string } | undefined;
  return str(dto.name) || str(user?.name) || str(dto.email).split("@")[0] || "Member";
}
function personEmail(dto: Dto): string {
  const user = dto.user as { email?: string } | undefined;
  return str(dto.email) || str(user?.email);
}

// ---- P37 view models ----
export function toInstitution(dto: InstitutionDto, orgId: string): Institution {
  const name = str(dto.displayName) || str(dto.name, "Institution");
  return {
    id: str(dto.id, orgId),
    name,
    shortName: str(dto.shortName) || name.split(/\s+/).map((w) => w[0]).slice(0, 3).join("").toUpperCase(),
    type: titleCase(str(dto.type) || str(dto.institutionType, "Institution")),
    city: str(dto.city) || str(dto.location, "—"),
    country: str(dto.country, "—"),
    academicYear: str(dto.academicYear, "—"),
  };
}

export function toDepartment(dto: DepartmentDto): Department {
  const head = typeof dto.head === "string" ? dto.head : dto.head?.name;
  return {
    id: dto.id,
    name: str(dto.name, "Department"),
    code: str(dto.code, "—"),
    head: str(dto.headName) || str(head, "—"),
    students: num(dto.studentCount ?? dto.students),
    activeCohorts: num(dto.activeCohorts ?? dto.cohortCount),
    learningCompletion: num(dto.learningCompletion ?? dto.completion),
    projectsCompleted: num(dto.projectsCompleted),
    validEvidence: num(dto.validEvidence),
  };
}

export function toMember(dto: MemberDto): Member & { apiRole: string; userId?: string } {
  const apiRole = str(dto.role, "STUDENT");
  return {
    id: dto.id,
    name: personName(dto),
    email: personEmail(dto),
    roleId: toUiRole(apiRole),
    scope: str(dto.scope, "Institution"),
    status: /invit|pending|suspend/i.test(str(dto.status)) ? "Invited" : "Active",
    apiRole,
    userId: str(dto.userId) || (dto.user as { id?: string } | undefined)?.id,
  };
}

export function memberToStudent(dto: MemberDto): InstStudent {
  const status = str(dto.status).toLowerCase();
  return {
    id: dto.id,
    name: personName(dto),
    email: personEmail(dto),
    departmentId: str(dto.departmentId),
    cohortId: str(dto.cohortId),
    year: str(dto.year, "—"),
    status: /invit|pending/.test(status) ? "Invited" : /paus|suspend|removed/.test(status) ? "Paused" : "Active",
    completion: num(dto.completion ?? dto.progress),
    projects: num(dto.projects),
    evidence: num(dto.evidence),
    lastActive: timeAgo(str(dto.lastActiveAt) || undefined),
  };
}

export function memberToInstructor(dto: MemberDto): Instructor {
  return {
    id: dto.id,
    name: personName(dto),
    email: personEmail(dto),
    departmentId: str(dto.departmentId),
    title: titleCase(str(dto.role, "INSTRUCTOR")),
    cohorts: num(dto.cohortCount ?? dto.cohorts),
    students: num(dto.studentCount ?? dto.students),
    reviewsPending: num(dto.reviewsPending),
    reviewsDone: num(dto.reviewsDone),
  };
}

export function toCohort(dto: CohortDto): Cohort {
  const raw = str(dto.status).toLowerCase();
  const lead = typeof dto.leadInstructor === "string" ? dto.leadInstructor : dto.leadInstructor?.name;
  return {
    id: dto.id,
    code: str(dto.code, dto.id.slice(0, 8)),
    name: str(dto.name, "Cohort"),
    departmentId: str(dto.departmentId),
    instructor: str(dto.instructorName) || str(lead, "—"),
    students: num(dto.studentCount ?? dto.enrolled ?? dto.members ?? (dto.counts as Dto | undefined)?.students),
    completion: num(dto.completion ?? dto.progress),
    program: str(dto.programName) || str(dto.learningPath, "—"),
    activeProjects: num(dto.activeProjects),
    status: /complet|archiv|closed|ended|cancel/.test(raw) ? "Completed"
      : /draft|upcoming|planned|starting|open_for_enrollment/.test(raw) ? "Starting soon" : "Active",
  };
}

export function toCurriculumAssignment(dto: CurriculumItemDto, cohortId: string): CurriculumAssignment {
  const raw = str(dto.status).toLowerCase();
  return {
    id: dto.id,
    path: str(dto.path) || str(dto.title) || str(dto.name, "Curriculum item"),
    cohortId: str(dto.cohortId, cohortId),
    version: str(dto.version, "—"),
    assignedBy: str(dto.assignedBy, "—"),
    dueDate: fmtDate(str(dto.dueDate) || str(dto.dueAt) || str(dto.endsAt) || undefined),
    completion: num(dto.completion ?? dto.progress),
    status: /draft|await|pending/.test(raw) ? "Awaiting publication" : "Published",
  };
}

export function toInstAnnouncement(dto: AnnouncementDto): InstAnnouncement {
  const raw = str(dto.status).toLowerCase();
  return {
    id: dto.id,
    title: str(dto.title, "Announcement"),
    body: str(dto.body) || str(dto.content),
    audience: str(dto.audience, "Cohort"),
    status: /schedul/.test(raw) ? "Scheduled" : /draft/.test(raw) ? "Draft" : "Published",
    dateLabel: fmtDate(str(dto.publishedAt) || str(dto.scheduledFor) || str(dto.createdAt) || undefined),
  };
}

export interface InstitutionKpis {
  students: number; studentsActive: number; instructors: number;
  cohorts: number; cohortsStarting: number; completion: number;
  projects: number; projectsCompleted: number; evidence: number;
}
export const EMPTY_KPIS: InstitutionKpis = {
  students: 0, studentsActive: 0, instructors: 0, cohorts: 0,
  cohortsStarting: 0, completion: 0, projects: 0, projectsCompleted: 0, evidence: 0,
};
export function toKpis(source: OverviewDto | AnalyticsDto | null, derived: Partial<InstitutionKpis>): InstitutionKpis {
  const k = (source?.kpis ?? source?.stats ?? (source as OverviewDto | null)?.counts ?? {}) as Dto;
  const pick = (keys: string[], fallback: number) => {
    for (const key of keys) if (k[key] !== undefined) return num(k[key]);
    return fallback;
  };
  return {
    students: pick(["students", "studentCount", "totalStudents"], derived.students ?? 0),
    studentsActive: pick(["studentsActive", "activeStudents"], derived.studentsActive ?? derived.students ?? 0),
    instructors: pick(["instructors", "instructorCount", "faculty"], derived.instructors ?? 0),
    cohorts: pick(["cohorts", "cohortCount", "activeCohorts"], derived.cohorts ?? 0),
    cohortsStarting: pick(["cohortsStarting", "upcomingCohorts"], derived.cohortsStarting ?? 0),
    completion: pick(["completion", "learningCompletion", "averageCompletion"], derived.completion ?? 0),
    projects: pick(["projects", "projectCount", "assignments"], derived.projects ?? 0),
    projectsCompleted: pick(["projectsCompleted", "completedProjects", "submissions"], derived.projectsCompleted ?? 0),
    evidence: pick(["evidence", "validEvidence", "evidenceCount"], derived.evidence ?? 0),
  };
}

export interface ActivityPoint { label: string; learners: number; contributors: number }
export function toActivitySeries(source: OverviewDto | AnalyticsDto | null): ActivityPoint[] {
  const raw = (source as AnalyticsDto | null)?.activity ?? (source as AnalyticsDto | null)?.series;
  const rows = Array.isArray(raw) ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as Dto).points) ? (raw as Dto).points as unknown[]
    : [];
  return rows.map((r, i) => {
    const row = (r ?? {}) as Dto;
    return {
      label: str(row.label) || str(row.date) || str(row.week) || `Point ${i + 1}`,
      learners: num(row.learners ?? row.active ?? row.activeStudents ?? row.count),
      contributors: num(row.contributors ?? row.done ?? row.completed ?? row.submissions),
    };
  });
}
export function toOutcomes(source: OverviewDto | AnalyticsDto | null) {
  const o = (source?.outcomes ?? {}) as Dto;
  return {
    completed: num(o.completed),
    inProgress: num(o.inProgress ?? o.in_progress),
    notStarted: num(o.notStarted ?? o.not_started),
    paused: num(o.paused),
  };
}
export function toSkills(source: AnalyticsDto | null): SkillCoverage[] {
  const rows = source?.skills ?? source?.techCoverage ?? [];
  return rows.map((r) => ({
    skill: str(r.skill) || str(r.tech) || str(r.name, "Skill"),
    students: num(r.students ?? r.evidence),
    coverage: num(r.coverage),
    evidence: num(r.evidence),
  }));
}
export function toAttention(source: OverviewDto | null): AttentionItem[] {
  return (source?.attention ?? []).map((r, i) => ({
    id: str(r.id, `att-${i}`),
    title: str(r.title, "Needs attention"),
    detail: str(r.detail) || str(r.description),
    action: str(r.action, "View"),
    view: (str(r.view, "overview") as AttentionItem["view"]),
  }));
}
export function toActivityFeed(source: OverviewDto | null): ActivityItem[] {
  return (source?.recentActivity ?? []).map((r, i) => ({
    id: str(r.id, `act-${i}`),
    text: str(r.text) || str(r.action) || str(r.title, "Activity"),
    time: timeAgo(str(r.createdAt) || str(r.time) || undefined),
  }));
}

// ---- P38 view models ----
export function toCohortInfo(dto: CohortDto, cohortId: string): CohortInfo {
  return {
    id: str(dto.id, cohortId),
    code: str(dto.code, cohortId.slice(0, 8)),
    name: str(dto.name, "Cohort"),
    department: str(dto.departmentName, "—"),
    semester: num(dto.semester, 1),
    academicYear: str(dto.academicYear, "—"),
    start: fmtDate(str(dto.startsAt) || str(dto.startDate) || undefined),
    end: fmtDate(str(dto.endsAt) || str(dto.endDate) || undefined),
    capacity: num(dto.capacity),
    enrolled: num(dto.studentCount ?? dto.enrolled ?? dto.members ?? (dto.counts as Dto | undefined)?.students),
    currentWeek: num(dto.currentWeek),
    durationWeeks: num(dto.durationWeeks),
    learningPath: str(dto.learningPath) || str(dto.programName, "—"),
    status: statusLabel(dto.status),
  };
}

export function toCohortStudent(dto: CohortMemberDto): CohortStudent & { userId?: string; apiRole: string } {
  const raw = str(dto.status).toLowerCase();
  const progress = num(dto.progress ?? dto.completion);
  return {
    id: dto.id,
    name: personName(dto),
    email: personEmail(dto),
    roll: str(dto.roll) || str(dto.rollNumber, "—"),
    progress,
    assignments: num(dto.assignmentsDone ?? dto.assignments),
    projects: num(dto.projects),
    evidence: num(dto.evidence),
    attendance: num(dto.attendance ?? dto.attendancePercent),
    status: /invit|pending/.test(raw) ? "Invited"
      : /leave|paus/.test(raw) ? "On leave"
      : /risk/.test(raw) || (progress > 0 && progress < 50) ? "At risk" : "Active",
    lastActive: timeAgo(str(dto.lastActiveAt) || undefined),
    team: str(dto.team) || str(dto.teamName, "Unassigned"),
    userId: str(dto.userId) || (dto.user as { id?: string } | undefined)?.id,
    apiRole: str(dto.role, "STUDENT"),
  };
}

export function toTeachingMember(dto: CohortMemberDto): TeachingMember {
  return {
    name: personName(dto),
    role: titleCase(str(dto.role, "INSTRUCTOR")),
    load: str(dto.load, "Teaching team"),
  };
}

export function toPhases(items: CurriculumItemDto[]): Phase[] {
  return items.map((item, i) => {
    const progress = num(item.progress ?? item.completion);
    const raw = str(item.status).toLowerCase();
    return {
      weeks: str(item.weeks, `Item ${i + 1}`),
      title: str(item.title) || str(item.name) || str(item.path, "Curriculum item"),
      state: /complet|done/.test(raw) || progress >= 100 ? "Completed phase"
        : /current|active|publish|in.?progress/.test(raw) || progress > 0 ? "Current phase"
        : "Upcoming",
      progress,
      modules: (item.modules ?? []).map((m) =>
        typeof m === "string" ? m : str(m.title) || str(m.name)).filter(Boolean),
    };
  });
}

export function toAssignment(dto: AssignmentDto): Assignment {
  const raw = str(dto.status).toLowerCase();
  return {
    id: dto.id,
    title: str(dto.title, "Assignment"),
    type: titleCase(str(dto.type) || str(dto.kind, "Assignment")),
    due: fmtDate(str(dto.dueAt) || str(dto.dueDate) || undefined),
    status: /draft/.test(raw) ? "Draft"
      : /closed|ended/.test(raw) ? "Closed"
      : /schedul/.test(raw) ? "Scheduled" : "Published",
    submitted: num(dto.submissionCount ?? dto.submitted),
    total: num(dto.total),
    points: num(dto.maxPoints ?? dto.maxScore ?? dto.points, 100),
    phase: str(dto.phase, "—"),
    instructions: str(dto.instructions) || str(dto.description),
  };
}

export function toSubmission(dto: SubmissionDto): Submission & { gradeId?: string; gradeStatus?: string } {
  const raw = str(dto.status).toLowerCase();
  const gradeObj = dto.grade && typeof dto.grade === "object" ? dto.grade : null;
  const score = gradeObj ? num(gradeObj.pointsAwarded ?? gradeObj.score ?? gradeObj.value, NaN)
    : typeof dto.grade === "number" ? dto.grade
    : dto.score !== undefined ? num(dto.score, NaN) : NaN;
  return {
    id: dto.id,
    assignmentId: str(dto.assignmentId),
    student: str(dto.studentName) || str(dto.student?.name, "Student"),
    submittedAt: fmtDate(str(dto.submittedAt) || str(dto.createdAt) || undefined),
    status: /late/.test(raw) ? "Late"
      : /change|revision/.test(raw) ? "Changes requested"
      : Number.isFinite(score) || /grad/.test(raw) ? "Graded" : "Submitted",
    grade: Number.isFinite(score) ? score : undefined,
    feedback: str(dto.feedback) || (gradeObj ? str(gradeObj.feedback) : "") || undefined,
    repo: str(dto.repoUrl) || str(dto.repo) || str(dto.url)
      || str(((dto.currentRevision as Dto | undefined)?.content as Dto | undefined)?.links instanceof Array
        ? (((dto.currentRevision as Dto).content as Dto).links as Dto[])[0]?.url : undefined),
    gradeId: gradeObj?.id,
    gradeStatus: gradeObj ? str(gradeObj.status) || (gradeObj.released ? "RELEASED" : "DRAFT") : undefined,
  };
}

export function toCohortEvent(dto: CalendarEventDto): CohortEvent {
  return {
    id: dto.id,
    title: str(dto.title, "Event"),
    date: fmtDate(str(dto.startsAt) || str(dto.date) || undefined),
    kind: titleCase(str(dto.kind) || str(dto.type, "Event")),
    detail: str(dto.description),
  };
}

export function toCohortAnnouncement(dto: AnnouncementDto): CohortAnnouncement {
  const inst = toInstAnnouncement(dto);
  return { id: inst.id, title: inst.title, body: inst.body, status: inst.status, date: inst.dateLabel, audience: inst.audience };
}

export function toDiscussion(dto: DiscussionDto): DiscussionPost {
  return {
    id: dto.id,
    author: str(dto.authorName) || str(dto.author?.name, "Member"),
    title: str(dto.title, "Discussion"),
    body: str(dto.body),
    replies: num(dto.replyCount ?? dto.replies),
    tag: str(dto.tag, "General"),
    time: timeAgo(str(dto.createdAt) || undefined),
  };
}

// ---- gradebook: normalise rows/cells/grades shapes into a matrix ----
export interface GradebookCell {
  submissionId?: string; gradeId?: string; score?: number;
  status: "none" | "draft" | "released"; feedback?: string;
}
export interface GradebookView {
  assignments: { id: string; title: string; maxScore: number }[];
  rows: { studentId: string; name: string; cells: Record<string, GradebookCell> }[];
}
export function toGradebookView(dto: GradebookDto | null, fallbackAssignments: Assignment[]): GradebookView {
  if (!dto) return { assignments: fallbackAssignments.map((a) => ({ id: a.id, title: a.title, maxScore: a.points })), rows: [] };
  const assignments = (dto.assignments ?? []).map((a) => ({
    id: a.id, title: str(a.title, "Assignment"), maxScore: num(a.maxScore, 100),
  }));
  const cols = assignments.length ? assignments
    : fallbackAssignments.map((a) => ({ id: a.id, title: a.title, maxScore: a.points }));
  const rowMap = new Map<string, { studentId: string; name: string; cells: Record<string, GradebookCell> }>();
  const ensure = (studentId: string, name: string) => {
    if (!rowMap.has(studentId)) rowMap.set(studentId, { studentId, name: name || "Student", cells: {} });
    return rowMap.get(studentId)!;
  };
  for (const s of dto.students ?? []) {
    const student = (s as Dto).student as Dto | undefined;
    ensure(str(s.userId) || str(student?.id) || s.id, str(s.name) || str(student?.name));
  }
  const putCell = (studentId: string, name: string, assignmentId: string, cell: GradebookCell) => {
    if (!studentId || !assignmentId) return;
    ensure(studentId, name).cells[assignmentId] = cell;
  };
  const cellOf = (r: Dto): GradebookCell => {
    const grade = (r.grade && typeof r.grade === "object" ? r.grade : r) as Dto;
    const rawStatus = str(grade.status).toLowerCase();
    const released = grade.released === true || /release|publish/.test(rawStatus);
    const scoreRaw = grade.pointsAwarded ?? grade.score ?? grade.value ?? r.score;
    return {
      submissionId: str(r.submissionId) || undefined,
      gradeId: str(grade.id) || str(r.gradeId) || undefined,
      score: scoreRaw === undefined || scoreRaw === null ? undefined : num(scoreRaw),
      status: released ? "released"
        : scoreRaw === undefined || scoreRaw === null ? "none"
        : /graded|draft/.test(rawStatus) || rawStatus === "" ? "draft" : "none",
      feedback: str(grade.feedback) || undefined,
    };
  };
  // Backend shape: students[].cells[] (assignmentId, pointsAwarded,
  // status GRADED|RELEASED|SUBMITTED|UNGRADED|MISSING, gradeId).
  for (const row of (dto.students ?? []) as Dto[]) {
    const student = row.student as Dto | undefined;
    const studentId = str(row.studentId) || str(row.userId) || str(student?.id) || str(row.id);
    const name = str(row.studentName) || str(row.name) || str(student?.name);
    if (!studentId) continue;
    ensure(studentId, name);
    for (const c of (Array.isArray(row.cells) ? row.cells : []) as Dto[]) {
      putCell(studentId, name, str(c.assignmentId), cellOf(c));
    }
  }
  for (const row of dto.rows ?? []) {
    const studentId = str(row.studentId) || str(row.userId) || str(row.id);
    const name = str(row.studentName) || str(row.name);
    ensure(studentId, name);
    const cells = (row.cells ?? row.grades ?? {}) as Record<string, unknown> | unknown[];
    if (Array.isArray(cells)) {
      for (const c of cells) {
        const cell = (c ?? {}) as Dto;
        putCell(studentId, name, str(cell.assignmentId), cellOf(cell));
      }
    } else {
      for (const [assignmentId, c] of Object.entries(cells)) {
        putCell(studentId, name, assignmentId, cellOf((c ?? {}) as Dto));
      }
    }
  }
  for (const cell of dto.cells ?? []) {
    putCell(str(cell.studentId) || str(cell.userId), str(cell.studentName), str(cell.assignmentId), cellOf(cell));
  }
  for (const grade of dto.grades ?? []) {
    putCell(str(grade.studentId) || str(grade.userId), str(grade.studentName), str(grade.assignmentId), cellOf(grade as Dto));
  }
  return { assignments: cols, rows: [...rowMap.values()] };
}
