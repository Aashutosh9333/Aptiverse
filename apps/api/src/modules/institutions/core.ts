// B14 institutions core: pure domain rules (no DB, no authorization
// lookups). Roles, permission matrix, lifecycle machines, grade and
// attendance calculation, bulk-enrollment CSV validation, ICS export.
// Scope enforcement (which department/program/cohort a grant covers)
// lives in service.ts; this file defines what each role may do at all.
//
// B13 research is built: institution/department/cohort research
// collections live in modules/research (ResearchCollection scopes).
// institution.research.read = read scoped collections;
// institution.research.manage = create/manage them (coordinator +
// owner/admin). Personal libraries stay private to each user.

export const INSTITUTION_ROLES = [
  "INSTITUTION_OWNER",
  "INSTITUTION_ADMIN",
  "ACADEMIC_DIRECTOR",
  "DEPARTMENT_HEAD",
  "PROGRAM_COORDINATOR",
  "INSTRUCTOR",
  "TEACHING_ASSISTANT",
  "MENTOR",
  "RESEARCH_COORDINATOR",
  "STUDENT",
  "OBSERVER",
] as const;
export type InstitutionRole = (typeof INSTITUTION_ROLES)[number];

export function isInstitutionRole(v: string): v is InstitutionRole {
  return (INSTITUTION_ROLES as readonly string[]).includes(v);
}

/** Escalation rank: an actor may grant only roles strictly below their
 *  own rank, except INSTITUTION_OWNER who may grant any role including
 *  INSTITUTION_OWNER (ownership sharing/transfer). */
export const ROLE_RANK: Record<InstitutionRole, number> = {
  INSTITUTION_OWNER: 100,
  INSTITUTION_ADMIN: 90,
  ACADEMIC_DIRECTOR: 80,
  DEPARTMENT_HEAD: 70,
  PROGRAM_COORDINATOR: 60,
  INSTRUCTOR: 50,
  RESEARCH_COORDINATOR: 45,
  TEACHING_ASSISTANT: 40,
  MENTOR: 30,
  STUDENT: 10,
  OBSERVER: 5,
};

export function canGrantRole(
  actorRole: InstitutionRole,
  targetRole: InstitutionRole,
): boolean {
  if (actorRole === "INSTITUTION_OWNER") return true;
  return ROLE_RANK[actorRole] > ROLE_RANK[targetRole];
}

/** May the actor modify (role/status/remove) a member holding
 *  targetRole? Owners may modify anyone (final-owner rule is separate);
 *  everyone else only strictly-lower-rank members. */
export function canManageMemberRole(
  actorRole: InstitutionRole,
  targetRole: InstitutionRole,
): boolean {
  if (actorRole === "INSTITUTION_OWNER") return true;
  return ROLE_RANK[actorRole] > ROLE_RANK[targetRole];
}

export const INSTITUTION_PERMISSIONS = [
  "institution.read",
  "institution.update",
  "institution.settings.manage",
  "institution.verification.request",
  "institution.members.read",
  "institution.members.manage",
  "institution.invitations.manage",
  "institution.roles.manage",
  "institution.departments.manage",
  "institution.programs.manage",
  "institution.terms.manage",
  "institution.cohorts.read",
  "institution.cohorts.manage",
  "institution.cohorts.members.manage",
  "institution.curriculum.manage",
  "institution.assignments.read",
  "institution.assignments.manage",
  "institution.submissions.read",
  "institution.submissions.submit",
  "institution.grades.read",
  "institution.grades.read.own",
  "institution.grades.write",
  "institution.grades.release",
  "institution.attendance.read",
  "institution.attendance.read.own",
  "institution.attendance.write",
  "institution.calendar.read",
  "institution.calendar.manage",
  "institution.announcements.read",
  "institution.announcements.manage",
  "institution.discussions.read",
  "institution.discussions.post",
  "institution.resources.read",
  "institution.resources.manage",
  "institution.progress.read",
  "institution.progress.read.own",
  "institution.analytics.read",
  "institution.reports.export",
  "institution.audit.read",
  "institution.completion.issue",
  "institution.completion.read.own",
  "institution.research.read",
  "institution.research.manage",
  "institution.messaging.manage",
] as const;
export type InstitutionPermission =
  (typeof INSTITUTION_PERMISSIONS)[number];

const ALL: InstitutionPermission[] = [...INSTITUTION_PERMISSIONS];

/**
 * Permission matrix. Grants are scope-limited in service.ts: an
 * INSTITUTION-scope assignment applies org-wide, DEPARTMENT/PROGRAM/
 * COHORT-scope assignments and cohort memberships apply only inside
 * that scope, and *.own permissions apply only to the actor's own
 * records. Platform (B10) permissions are a separate system:
 * INSTITUTION_OWNER holds NO platform permission, and platform admins
 * hold no institution permission by virtue of their platform role
 * (verification decision is the one explicit bridge).
 */
export const ROLE_PERMISSIONS: Record<
  InstitutionRole,
  InstitutionPermission[]
> = {
  INSTITUTION_OWNER: ALL,
  INSTITUTION_ADMIN: ALL,
  ACADEMIC_DIRECTOR: [
    "institution.read", "institution.members.read",
    "institution.invitations.manage", "institution.departments.manage",
    "institution.programs.manage", "institution.terms.manage",
    "institution.cohorts.read", "institution.cohorts.manage",
    "institution.cohorts.members.manage", "institution.curriculum.manage",
    "institution.assignments.read", "institution.assignments.manage",
    "institution.submissions.read", "institution.grades.read",
    "institution.grades.write", "institution.grades.release",
    "institution.attendance.read", "institution.attendance.write",
    "institution.calendar.read", "institution.calendar.manage",
    "institution.announcements.read", "institution.announcements.manage",
    "institution.discussions.read", "institution.discussions.post",
    "institution.resources.read", "institution.resources.manage",
    "institution.progress.read", "institution.analytics.read",
    "institution.reports.export", "institution.completion.issue",
    "institution.messaging.manage",
  ],
  DEPARTMENT_HEAD: [
    "institution.read", "institution.members.read",
    "institution.invitations.manage", "institution.programs.manage",
    "institution.cohorts.read", "institution.cohorts.manage",
    "institution.cohorts.members.manage", "institution.curriculum.manage",
    "institution.assignments.read", "institution.assignments.manage",
    "institution.submissions.read", "institution.grades.read",
    "institution.grades.write", "institution.grades.release",
    "institution.attendance.read", "institution.attendance.write",
    "institution.calendar.read", "institution.calendar.manage",
    "institution.announcements.read", "institution.announcements.manage",
    "institution.discussions.read", "institution.discussions.post",
    "institution.resources.read", "institution.resources.manage",
    "institution.progress.read", "institution.analytics.read",
    "institution.reports.export", "institution.completion.issue",
    "institution.messaging.manage",
  ],
  PROGRAM_COORDINATOR: [
    "institution.read", "institution.members.read",
    "institution.invitations.manage",
    "institution.cohorts.read", "institution.cohorts.manage",
    "institution.cohorts.members.manage", "institution.curriculum.manage",
    "institution.assignments.read", "institution.assignments.manage",
    "institution.submissions.read", "institution.grades.read",
    "institution.attendance.read",
    "institution.calendar.read", "institution.calendar.manage",
    "institution.announcements.read", "institution.announcements.manage",
    "institution.discussions.read", "institution.discussions.post",
    "institution.resources.read", "institution.resources.manage",
    "institution.progress.read", "institution.analytics.read",
    "institution.reports.export", "institution.messaging.manage",
  ],
  INSTRUCTOR: [
    "institution.read", "institution.members.read",
    "institution.cohorts.read", "institution.cohorts.members.manage",
    "institution.curriculum.manage",
    "institution.assignments.read", "institution.assignments.manage",
    "institution.submissions.read", "institution.grades.read",
    "institution.grades.write", "institution.grades.release",
    "institution.attendance.read", "institution.attendance.write",
    "institution.calendar.read", "institution.calendar.manage",
    "institution.announcements.read", "institution.announcements.manage",
    "institution.discussions.read", "institution.discussions.post",
    "institution.resources.read", "institution.resources.manage",
    "institution.progress.read", "institution.analytics.read",
    "institution.messaging.manage",
  ],
  TEACHING_ASSISTANT: [
    "institution.read", "institution.cohorts.read",
    "institution.assignments.read", "institution.submissions.read",
    "institution.grades.read", "institution.grades.write",
    "institution.attendance.read", "institution.attendance.write",
    "institution.calendar.read",
    "institution.announcements.read",
    "institution.discussions.read", "institution.discussions.post",
    "institution.resources.read", "institution.progress.read",
  ],
  MENTOR: [
    "institution.read", "institution.cohorts.read",
    "institution.assignments.read",
    "institution.calendar.read", "institution.announcements.read",
    "institution.discussions.read", "institution.discussions.post",
    "institution.resources.read", "institution.progress.read",
  ],
  RESEARCH_COORDINATOR: [
    "institution.read", "institution.cohorts.read",
    "institution.calendar.read", "institution.announcements.read",
    "institution.discussions.read", "institution.discussions.post",
    "institution.resources.read", "institution.resources.manage",
    "institution.research.read", "institution.research.manage",
  ],
  STUDENT: [
    "institution.read", "institution.cohorts.read",
    "institution.assignments.read", "institution.submissions.submit",
    "institution.grades.read.own", "institution.attendance.read.own",
    "institution.calendar.read", "institution.announcements.read",
    "institution.discussions.read", "institution.discussions.post",
    "institution.resources.read", "institution.progress.read.own",
    "institution.completion.read.own",
  ],
  OBSERVER: [
    "institution.read", "institution.cohorts.read",
    "institution.calendar.read", "institution.announcements.read",
    "institution.discussions.read", "institution.resources.read",
  ],
};

export function roleHasPermission(
  role: string,
  permission: InstitutionPermission,
): boolean {
  if (!isInstitutionRole(role)) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

/** OrganizationMember.role mapping (B05/B06 vocabulary preserved).
 *  "member" is outside ORG_ROLES, so recruitment grantFor() returns
 *  null (deny) — institution students/staff gain no hiring access. */
export function orgMemberRoleFor(role: InstitutionRole): string {
  if (role === "INSTITUTION_OWNER") return "owner";
  if (role === "INSTITUTION_ADMIN") return "admin";
  return "member";
}

export const ORG_CAPABILITIES = [
  "EMPLOYER",
  "EDUCATIONAL_INSTITUTION",
  "TRAINING_PROVIDER",
  "RESEARCH_ORGANIZATION",
] as const;
export type OrgCapability = (typeof ORG_CAPABILITIES)[number];

export const INSTITUTION_TYPES = [
  "UNIVERSITY",
  "COLLEGE",
  "SCHOOL",
  "TRAINING_PROVIDER",
  "BOOTCAMP",
  "OTHER",
] as const;

export const COHORT_STATUSES = [
  "DRAFT",
  "OPEN_FOR_ENROLLMENT",
  "ACTIVE",
  "COMPLETED",
  "ARCHIVED",
  "CANCELLED",
] as const;
export type CohortStatus = (typeof COHORT_STATUSES)[number];

/** Cohort lifecycle. ARCHIVED/CANCELLED are terminal; COMPLETED may be
 *  archived. Roster additions require OPEN_FOR_ENROLLMENT or ACTIVE
 *  (staff may be added in DRAFT so a cohort can be prepared). */
export const COHORT_TRANSITIONS: Record<CohortStatus, CohortStatus[]> = {
  DRAFT: ["OPEN_FOR_ENROLLMENT", "ACTIVE", "CANCELLED", "ARCHIVED"],
  OPEN_FOR_ENROLLMENT: ["ACTIVE", "DRAFT", "CANCELLED", "ARCHIVED"],
  ACTIVE: ["COMPLETED", "CANCELLED", "ARCHIVED"],
  COMPLETED: ["ARCHIVED"],
  ARCHIVED: [],
  CANCELLED: ["ARCHIVED"],
};

export function canTransitionCohort(from: string, to: string): boolean {
  return (COHORT_TRANSITIONS[from as CohortStatus] ?? []).includes(
    to as CohortStatus,
  );
}

export function cohortAcceptsStudents(status: string): boolean {
  return status === "OPEN_FOR_ENROLLMENT" || status === "ACTIVE";
}
export function cohortAcceptsStaff(status: string): boolean {
  return ["DRAFT", "OPEN_FOR_ENROLLMENT", "ACTIVE"].includes(status);
}

export const ASSIGNMENT_TYPES = [
  "ASSIGNMENT",
  "QUIZ",
  "PROJECT",
  "LAB",
  "PRESENTATION",
  "OTHER",
] as const;
export const ASSIGNMENT_STATUSES = [
  "DRAFT",
  "PUBLISHED",
  "CLOSED",
  "ARCHIVED",
] as const;
export const LATE_POLICIES = [
  "ACCEPT_LATE",
  "REJECT_LATE",
  "ACCEPT_WITH_PENALTY",
] as const;
export type LatePolicy = (typeof LATE_POLICIES)[number];

export const GRADE_STATUSES = [
  "UNGRADED",
  "MISSING",
  "SUBMITTED",
  "EXCUSED",
  "GRADED",
  "RELEASED",
] as const;
export type GradeStatus = (typeof GRADE_STATUSES)[number];

export const ATTENDANCE_STATUSES = [
  "PRESENT",
  "ABSENT",
  "LATE",
  "EXCUSED",
  "NOT_RECORDED",
] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const CURRICULUM_KINDS = [
  "LEARNING_PATH",
  "COURSE",
  "TOPIC",
  "PROJECT",
  "RESOURCE",
  "QUIZ",
] as const;
export type CurriculumKind = (typeof CURRICULUM_KINDS)[number];

export const SCOPE_TYPES = [
  "INSTITUTION",
  "DEPARTMENT",
  "PROGRAM",
  "COHORT",
] as const;
export type ScopeType = (typeof SCOPE_TYPES)[number];

/** Institution settings (InstitutionProfile.settings JSON). Unknown
 *  keys are rejected by the route schema; defaults apply when absent. */
export interface InstitutionSettings {
  /** manual = staff release each grade; auto = grading releases. */
  gradeReleasePolicy: "manual" | "auto";
  /** exclude = MISSING cells never count; zero = MISSING past due
   *  counts as 0. UNGRADED/SUBMITTED never count either way. */
  missingGradePolicy: "exclude" | "zero";
  lateSubmissionDefault: LatePolicy;
  attendanceRequired: boolean;
  completionThresholds: {
    curriculumPercent: number;
    gradePercent: number;
    attendancePercent: number;
  };
  /** Analytics groups smaller than this are flagged smallGroup. */
  smallGroupThreshold: number;
}

export const DEFAULT_SETTINGS: InstitutionSettings = {
  gradeReleasePolicy: "manual",
  missingGradePolicy: "exclude",
  lateSubmissionDefault: "ACCEPT_LATE",
  attendanceRequired: true,
  completionThresholds: {
    curriculumPercent: 80,
    gradePercent: 40,
    attendancePercent: 75,
  },
  smallGroupThreshold: 5,
};

export function settingsWithDefaults(raw: unknown): InstitutionSettings {
  const r = (raw ?? {}) as Partial<InstitutionSettings>;
  return {
    gradeReleasePolicy:
      r.gradeReleasePolicy === "auto" ? "auto" : "manual",
    missingGradePolicy:
      r.missingGradePolicy === "zero" ? "zero" : "exclude",
    lateSubmissionDefault: (LATE_POLICIES as readonly string[]).includes(
      r.lateSubmissionDefault ?? "",
    )
      ? (r.lateSubmissionDefault as LatePolicy)
      : DEFAULT_SETTINGS.lateSubmissionDefault,
    attendanceRequired: r.attendanceRequired !== false,
    completionThresholds: {
      curriculumPercent: clampPercent(
        r.completionThresholds?.curriculumPercent,
        DEFAULT_SETTINGS.completionThresholds.curriculumPercent,
      ),
      gradePercent: clampPercent(
        r.completionThresholds?.gradePercent,
        DEFAULT_SETTINGS.completionThresholds.gradePercent,
      ),
      attendancePercent: clampPercent(
        r.completionThresholds?.attendancePercent,
        DEFAULT_SETTINGS.completionThresholds.attendancePercent,
      ),
    },
    smallGroupThreshold:
      typeof r.smallGroupThreshold === "number" &&
      r.smallGroupThreshold >= 1 &&
      r.smallGroupThreshold <= 100
        ? Math.floor(r.smallGroupThreshold)
        : DEFAULT_SETTINGS.smallGroupThreshold,
  };
}

function clampPercent(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v)
    ? Math.min(100, Math.max(0, v))
    : fallback;
}

// ---------------------------------------------------------------------------
// Grade calculation (pure, unit-tested).
//
// Definitions (also in docs/backend/B14):
// - A cell counts only when GRADED/RELEASED (points known), or MISSING
//   past due under missingGradePolicy="zero" (counts as 0).
// - UNGRADED, SUBMITTED (awaiting grading) and EXCUSED never count and
//   are never silently zero. EXCUSED also leaves the denominator.
// - Category percent = sum(pointsAwarded)/sum(maxPoints) over counted
//   cells in the category. Uncategorized assignments form an implicit
//   category with weight = 100 - sum(named weights), floored at 0; if
//   named weights already reach 100, uncategorized weight is 0 and they
//   are reported but do not move the total.
// - Total percent = weighted mean over categories that have at least
//   one counted cell, normalized by the sum of those categories'
//   weights (so a category with nothing graded yet neither helps nor
//   hurts). Null when nothing counts.
// - Rounding: percents rounded to 2 decimals (half-up via Math.round
//   on value*100); points are stored as given (max 2 decimals enforced
//   by the route schema).
// ---------------------------------------------------------------------------

export interface GradeCell {
  assignmentId: string;
  categoryId: string | null;
  maxPoints: number;
  status: GradeStatus;
  pointsAwarded: number | null;
  dueAt: Date | null;
}

export interface CategoryResult {
  categoryId: string | null;
  name: string;
  weight: number;
  countedCells: number;
  earnedPoints: number;
  possiblePoints: number;
  percent: number | null;
}

export interface GradebookResult {
  categories: CategoryResult[];
  totalPercent: number | null;
  countedCells: number;
  excusedCells: number;
  pendingCells: number;
  missingCells: number;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function cellCounts(
  cell: GradeCell,
  missingPolicy: "exclude" | "zero",
  now: Date,
): { counted: boolean; earned: number } {
  if (
    (cell.status === "GRADED" || cell.status === "RELEASED") &&
    cell.pointsAwarded !== null
  ) {
    return { counted: true, earned: cell.pointsAwarded };
  }
  if (
    cell.status === "MISSING" &&
    missingPolicy === "zero" &&
    cell.dueAt !== null &&
    cell.dueAt.getTime() < now.getTime()
  ) {
    return { counted: true, earned: 0 };
  }
  return { counted: false, earned: 0 };
}

export function calculateGradebook(input: {
  cells: GradeCell[];
  categories: { id: string; name: string; weight: number }[];
  missingPolicy: "exclude" | "zero";
  now?: Date;
}): GradebookResult {
  const now = input.now ?? new Date();
  const namedWeight = input.categories.reduce((s, c) => s + c.weight, 0);
  const buckets = new Map<string, CategoryResult>();
  for (const c of input.categories) {
    buckets.set(c.id, {
      categoryId: c.id, name: c.name, weight: c.weight,
      countedCells: 0, earnedPoints: 0, possiblePoints: 0, percent: null,
    });
  }
  buckets.set("", {
    categoryId: null, name: "Uncategorized",
    weight: Math.max(0, 100 - namedWeight),
    countedCells: 0, earnedPoints: 0, possiblePoints: 0, percent: null,
  });
  let excused = 0, pending = 0, missing = 0, counted = 0;
  for (const cell of input.cells) {
    if (cell.status === "EXCUSED") excused += 1;
    else if (cell.status === "UNGRADED" || cell.status === "SUBMITTED") pending += 1;
    else if (cell.status === "MISSING") missing += 1;
    const { counted: counts, earned } = cellCounts(cell, input.missingPolicy, now);
    if (!counts) continue;
    counted += 1;
    const bucket = buckets.get(cell.categoryId ?? "") ?? buckets.get("")!;
    bucket.countedCells += 1;
    bucket.earnedPoints = round2(bucket.earnedPoints + earned);
    bucket.possiblePoints = round2(bucket.possiblePoints + cell.maxPoints);
  }
  const categories = [...buckets.values()].filter(
    (b) => b.categoryId !== null || b.countedCells > 0,
  );
  let weightedSum = 0, weightTotal = 0;
  for (const b of categories) {
    b.percent =
      b.possiblePoints > 0
        ? round2((b.earnedPoints / b.possiblePoints) * 100)
        : null;
    if (b.percent !== null && b.weight > 0) {
      weightedSum += b.percent * b.weight;
      weightTotal += b.weight;
    }
  }
  return {
    categories,
    totalPercent:
      weightTotal > 0 ? round2(weightedSum / weightTotal) : null,
    countedCells: counted,
    excusedCells: excused,
    pendingCells: pending,
    missingCells: missing,
  };
}

// ---------------------------------------------------------------------------
// Attendance calculation (pure).
// Percent = (PRESENT + 0.5*LATE) / (PRESENT + ABSENT + LATE) * 100.
// EXCUSED and NOT_RECORDED leave the denominator. Null when no counted
// records. Rounded to 2 decimals.
// ---------------------------------------------------------------------------

export interface AttendanceSummary {
  present: number;
  absent: number;
  late: number;
  excused: number;
  notRecorded: number;
  counted: number;
  percent: number | null;
}

export function summarizeAttendance(
  statuses: AttendanceStatus[],
): AttendanceSummary {
  const s: AttendanceSummary = {
    present: 0, absent: 0, late: 0, excused: 0, notRecorded: 0,
    counted: 0, percent: null,
  };
  for (const st of statuses) {
    if (st === "PRESENT") s.present += 1;
    else if (st === "ABSENT") s.absent += 1;
    else if (st === "LATE") s.late += 1;
    else if (st === "EXCUSED") s.excused += 1;
    else s.notRecorded += 1;
  }
  s.counted = s.present + s.absent + s.late;
  s.percent =
    s.counted > 0
      ? round2(((s.present + 0.5 * s.late) / s.counted) * 100)
      : null;
  return s;
}

// ---------------------------------------------------------------------------
// Submission window (pure). Returns the decision for a submission
// attempt at `now` against an assignment window.
// ---------------------------------------------------------------------------

export type SubmissionDecision =
  | { ok: true; isLate: boolean }
  | { ok: false; code: string; message: string };

export function submissionDecision(input: {
  status: string;
  opensAt: Date | null;
  dueAt: Date | null;
  closesAt: Date | null;
  latePolicy: LatePolicy;
  now?: Date;
}): SubmissionDecision {
  const now = input.now ?? new Date();
  if (input.status !== "PUBLISHED") {
    return {
      ok: false, code: "ASSIGNMENT_NOT_OPEN",
      message: "This assignment is not open for submissions.",
    };
  }
  if (input.opensAt && now < input.opensAt) {
    return {
      ok: false, code: "ASSIGNMENT_NOT_OPEN",
      message: "This assignment has not opened yet.",
    };
  }
  if (input.closesAt && now > input.closesAt) {
    return {
      ok: false, code: "ASSIGNMENT_CLOSED",
      message: "The submission window has closed.",
    };
  }
  const isLate = Boolean(input.dueAt && now > input.dueAt);
  if (isLate && input.latePolicy === "REJECT_LATE") {
    return {
      ok: false, code: "LATE_SUBMISSION_REJECTED",
      message: "Late submissions are not accepted for this assignment.",
    };
  }
  return { ok: true, isLate };
}

// ---------------------------------------------------------------------------
// Bulk enrollment CSV (pure). Format: header row required, columns
// email,name,role,cohortCode,departmentCode,programCode (only email is
// mandatory per row; name is advisory — accounts are never created,
// invitations only). Quoted fields with commas/escaped quotes are
// supported; embedded newlines inside quotes are not (documented).
// ---------------------------------------------------------------------------

export interface BulkRow {
  line: number;
  email: string;
  name: string;
  role: string;
  cohortCode: string;
  departmentCode: string;
  programCode: string;
}

export interface BulkRowError {
  line: number;
  email: string;
  code: string;
  message: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i += 1; }
        else inQuotes = false;
      } else cur += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur); cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((v) => v.trim());
}

export function parseBulkCsv(csv: string): {
  rows: BulkRow[];
  errors: BulkRowError[];
} {
  const lines = csv.replace(/\r\n/g, "\n").split("\n");
  const errors: BulkRowError[] = [];
  const rows: BulkRow[] = [];
  let header: string[] | null = null;
  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    if (!raw.trim()) continue;
    const cells = parseCsvLine(raw);
    if (!header) {
      header = cells.map((c) => c.toLowerCase());
      if (!header.includes("email")) {
        errors.push({
          line: i + 1, email: "", code: "CSV_HEADER",
          message: "CSV header must include an email column.",
        });
        return { rows, errors };
      }
      continue;
    }
    const get = (col: string) => {
      const idx = header!.indexOf(col);
      return idx >= 0 ? (cells[idx] ?? "") : "";
    };
    rows.push({
      line: i + 1,
      email: get("email").toLowerCase(),
      name: get("name"),
      role: get("role").toUpperCase() || "STUDENT",
      cohortCode: get("cohortcode"),
      departmentCode: get("departmentcode"),
      programCode: get("programcode"),
    });
  }
  if (!header) {
    errors.push({
      line: 1, email: "", code: "CSV_EMPTY",
      message: "CSV is empty; a header row with an email column is required.",
    });
  }
  return { rows, errors };
}

/** Validate + dedupe bulk rows (pure part; existence checks for
 *  cohort/department/program codes and existing members happen in the
 *  service against the tenant's own rows). */
export function validateBulkRows(rows: BulkRow[]): {
  valid: BulkRow[];
  errors: BulkRowError[];
} {
  const errors: BulkRowError[] = [];
  const valid: BulkRow[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    if (!EMAIL_RE.test(row.email) || row.email.length > 200) {
      errors.push({
        line: row.line, email: row.email, code: "INVALID_EMAIL",
        message: "Email address is not valid.",
      });
      continue;
    }
    if (!isInstitutionRole(row.role)) {
      errors.push({
        line: row.line, email: row.email, code: "INVALID_ROLE",
        message: `Role must be one of: ${INSTITUTION_ROLES.join(", ")}.`,
      });
      continue;
    }
    const key = `${row.email}|${row.cohortCode}`;
    if (seen.has(key)) {
      errors.push({
        line: row.line, email: row.email, code: "DUPLICATE_ROW",
        message: "Duplicate email/cohort row in this file.",
      });
      continue;
    }
    seen.add(key);
    valid.push(row);
  }
  return { valid, errors };
}

// ---------------------------------------------------------------------------
// ICS calendar export (pure). UTC timestamps, CRLF, escaped text.
// ---------------------------------------------------------------------------

export function icsEscape(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function icsDate(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function buildIcs(input: {
  calendarName: string;
  events: {
    id: string;
    title: string;
    description: string;
    location: string;
    startsAt: Date;
    endsAt: Date;
    status: string;
  }[];
  now?: Date;
}): string {
  const stamp = icsDate(input.now ?? new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//APTIVERSE//B14 Institutions//EN",
    `X-WR-CALNAME:${icsEscape(input.calendarName)}`,
  ];
  for (const e of input.events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.id}@aptiverse`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDate(e.startsAt)}`,
      `DTEND:${icsDate(e.endsAt)}`,
      `SUMMARY:${icsEscape(e.title)}`,
    );
    if (e.description) lines.push(`DESCRIPTION:${icsEscape(e.description)}`);
    if (e.location) lines.push(`LOCATION:${icsEscape(e.location)}`);
    if (e.status === "CANCELLED") lines.push("STATUS:CANCELLED");
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

export const iso = (d: Date | string | null | undefined): string | null =>
  d ? new Date(d).toISOString() : null;
