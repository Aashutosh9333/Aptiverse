import { describe, expect, it } from "vitest";
import {
  INSTITUTION_PERMISSIONS,
  INSTITUTION_ROLES,
  ROLE_PERMISSIONS,
  buildIcs,
  calculateGradebook,
  canGrantRole,
  canManageMemberRole,
  canTransitionCohort,
  cohortAcceptsStaff,
  cohortAcceptsStudents,
  orgMemberRoleFor,
  parseBulkCsv,
  parseCsvLine,
  roleHasPermission,
  settingsWithDefaults,
  submissionDecision,
  summarizeAttendance,
  validateBulkRows,
  type GradeCell,
} from "../../apps/api/src/modules/institutions/core";
import {
  can,
  type InstitutionContext,
} from "../../apps/api/src/modules/institutions/service";
import {
  canReadThread,
  isPubliclyListable,
} from "../../apps/api/src/modules/community/core";
import { csvCell } from "../../apps/api/src/modules/admin/shared";

// B14 unit: role matrix + escalation, cohort lifecycle, grade and
// attendance calculation, submission windows, bulk CSV validation,
// ICS export, scoped authorization, cohort-thread privacy predicates.

describe("institution roles and permission matrix", () => {
  it("exactly the 11 roles", () => {
    expect([...INSTITUTION_ROLES]).toEqual([
      "INSTITUTION_OWNER", "INSTITUTION_ADMIN", "ACADEMIC_DIRECTOR",
      "DEPARTMENT_HEAD", "PROGRAM_COORDINATOR", "INSTRUCTOR",
      "TEACHING_ASSISTANT", "MENTOR", "RESEARCH_COORDINATOR",
      "STUDENT", "OBSERVER",
    ]);
  });

  it("owner and admin hold every institution permission, no platform keys", () => {
    expect(ROLE_PERMISSIONS.INSTITUTION_OWNER).toEqual([
      ...INSTITUTION_PERMISSIONS,
    ]);
    expect(ROLE_PERMISSIONS.INSTITUTION_ADMIN).toEqual([
      ...INSTITUTION_PERMISSIONS,
    ]);
    for (const role of INSTITUTION_ROLES) {
      for (const perm of ROLE_PERMISSIONS[role]) {
        expect(perm.startsWith("institution.")).toBe(true);
        expect(perm.startsWith("admin.")).toBe(false);
      }
    }
  });

  it("students see only own grades/attendance/progress", () => {
    expect(roleHasPermission("STUDENT", "institution.grades.read.own")).toBe(true);
    expect(roleHasPermission("STUDENT", "institution.grades.read")).toBe(false);
    expect(roleHasPermission("STUDENT", "institution.grades.write")).toBe(false);
    expect(roleHasPermission("STUDENT", "institution.reports.export")).toBe(false);
    expect(roleHasPermission("OBSERVER", "institution.discussions.post")).toBe(false);
    expect(roleHasPermission("OBSERVER", "institution.progress.read")).toBe(false);
    expect(roleHasPermission("TEACHING_ASSISTANT", "institution.grades.write")).toBe(true);
    expect(roleHasPermission("TEACHING_ASSISTANT", "institution.grades.release")).toBe(false);
    expect(roleHasPermission("INSTRUCTOR", "institution.grades.release")).toBe(true);
    expect(roleHasPermission("RESEARCH_COORDINATOR", "institution.research.read")).toBe(true);
    expect(roleHasPermission("STUDENT", "institution.research.read")).toBe(false);
  });

  it("escalation: grant only strictly below own rank, owner excepted", () => {
    expect(canGrantRole("INSTITUTION_OWNER", "INSTITUTION_OWNER")).toBe(true);
    expect(canGrantRole("INSTITUTION_ADMIN", "INSTITUTION_OWNER")).toBe(false);
    expect(canGrantRole("INSTITUTION_ADMIN", "INSTITUTION_ADMIN")).toBe(false);
    expect(canGrantRole("INSTITUTION_ADMIN", "ACADEMIC_DIRECTOR")).toBe(true);
    expect(canGrantRole("ACADEMIC_DIRECTOR", "DEPARTMENT_HEAD")).toBe(true);
    expect(canGrantRole("DEPARTMENT_HEAD", "ACADEMIC_DIRECTOR")).toBe(false);
    expect(canGrantRole("INSTRUCTOR", "STUDENT")).toBe(true);
    expect(canGrantRole("STUDENT", "OBSERVER")).toBe(true);
    expect(canGrantRole("OBSERVER", "STUDENT")).toBe(false);
    expect(canManageMemberRole("INSTITUTION_OWNER", "INSTITUTION_OWNER")).toBe(true);
    expect(canManageMemberRole("INSTITUTION_ADMIN", "INSTITUTION_OWNER")).toBe(false);
    expect(canManageMemberRole("INSTITUTION_ADMIN", "INSTRUCTOR")).toBe(true);
  });

  it("org member role mapping keeps recruitment vocabulary safe", () => {
    expect(orgMemberRoleFor("INSTITUTION_OWNER")).toBe("owner");
    expect(orgMemberRoleFor("INSTITUTION_ADMIN")).toBe("admin");
    expect(orgMemberRoleFor("STUDENT")).toBe("member");
    expect(orgMemberRoleFor("INSTRUCTOR")).toBe("member");
  });
});

describe("cohort lifecycle", () => {
  it("transitions follow the machine, terminal states stay terminal", () => {
    expect(canTransitionCohort("DRAFT", "OPEN_FOR_ENROLLMENT")).toBe(true);
    expect(canTransitionCohort("OPEN_FOR_ENROLLMENT", "ACTIVE")).toBe(true);
    expect(canTransitionCohort("ACTIVE", "COMPLETED")).toBe(true);
    expect(canTransitionCohort("COMPLETED", "ARCHIVED")).toBe(true);
    expect(canTransitionCohort("COMPLETED", "ACTIVE")).toBe(false);
    expect(canTransitionCohort("ARCHIVED", "ACTIVE")).toBe(false);
    expect(canTransitionCohort("CANCELLED", "ARCHIVED")).toBe(true);
    expect(canTransitionCohort("CANCELLED", "ACTIVE")).toBe(false);
    expect(canTransitionCohort("DRAFT", "COMPLETED")).toBe(false);
  });

  it("students join only open/active cohorts, staff also in draft", () => {
    expect(cohortAcceptsStudents("OPEN_FOR_ENROLLMENT")).toBe(true);
    expect(cohortAcceptsStudents("ACTIVE")).toBe(true);
    expect(cohortAcceptsStudents("DRAFT")).toBe(false);
    expect(cohortAcceptsStudents("COMPLETED")).toBe(false);
    expect(cohortAcceptsStaff("DRAFT")).toBe(true);
    expect(cohortAcceptsStaff("ARCHIVED")).toBe(false);
  });
});

const cell = (partial: Partial<GradeCell>): GradeCell => ({
  assignmentId: "a1",
  categoryId: null,
  maxPoints: 100,
  status: "UNGRADED",
  pointsAwarded: null,
  dueAt: null,
  ...partial,
});

describe("grade calculation", () => {
  it("weighted categories normalize over counted categories only", () => {
    const result = calculateGradebook({
      cells: [
        cell({ assignmentId: "a1", categoryId: "assign", status: "RELEASED", pointsAwarded: 80 }),
        cell({ assignmentId: "a2", categoryId: "assign", status: "GRADED", pointsAwarded: 100 }),
        cell({ assignmentId: "q1", categoryId: "quiz", maxPoints: 20, status: "RELEASED", pointsAwarded: 10 }),
      ],
      categories: [
        { id: "assign", name: "Assignments", weight: 40 },
        { id: "quiz", name: "Quizzes", weight: 30 },
        { id: "proj", name: "Project", weight: 30 },
      ],
      missingPolicy: "exclude",
    });
    // Assignments 90%, quizzes 50%, project uncounted:
    // (90*40 + 50*30) / 70 = 72.857 -> 72.86
    expect(result.totalPercent).toBe(72.86);
    expect(result.countedCells).toBe(3);
    const proj = result.categories.find((c) => c.categoryId === "proj");
    expect(proj?.percent).toBeNull();
  });

  it("ungraded/submitted/excused never count as zero", () => {
    const result = calculateGradebook({
      cells: [
        cell({ assignmentId: "a1", status: "RELEASED", pointsAwarded: 90 }),
        cell({ assignmentId: "a2", status: "UNGRADED" }),
        cell({ assignmentId: "a3", status: "SUBMITTED" }),
        cell({ assignmentId: "a4", status: "EXCUSED" }),
      ],
      categories: [],
      missingPolicy: "zero",
      now: new Date("2026-12-24T00:00:00Z"),
    });
    expect(result.totalPercent).toBe(90);
    expect(result.pendingCells).toBe(2);
    expect(result.excusedCells).toBe(1);
  });

  it("missing counts as zero only under explicit zero policy past due", () => {
    const past = new Date("2026-12-01T00:00:00Z");
    const now = new Date("2026-12-24T00:00:00Z");
    const cells = [
      cell({ assignmentId: "a1", status: "RELEASED", pointsAwarded: 100 }),
      cell({ assignmentId: "a2", status: "MISSING", dueAt: past }),
    ];
    expect(
      calculateGradebook({ cells, categories: [], missingPolicy: "exclude", now })
        .totalPercent,
    ).toBe(100);
    expect(
      calculateGradebook({ cells, categories: [], missingPolicy: "zero", now })
        .totalPercent,
    ).toBe(50);
    // Not yet due: never zero even under zero policy.
    const future = [
      cells[0],
      cell({ assignmentId: "a2", status: "MISSING", dueAt: new Date("2027-01-01T00:00:00Z") }),
    ];
    expect(
      calculateGradebook({ cells: future, categories: [], missingPolicy: "zero", now })
        .totalPercent,
    ).toBe(100);
  });

  it("uncategorized weight is the remainder to 100", () => {
    const result = calculateGradebook({
      cells: [
        cell({ assignmentId: "a1", categoryId: "assign", status: "RELEASED", pointsAwarded: 100 }),
        cell({ assignmentId: "a2", categoryId: null, status: "RELEASED", pointsAwarded: 0 }),
      ],
      categories: [{ id: "assign", name: "Assignments", weight: 40 }],
      missingPolicy: "exclude",
    });
    // (100*40 + 0*60) / 100 = 40
    expect(result.totalPercent).toBe(40);
  });

  it("nothing counted means null total, not zero", () => {
    const result = calculateGradebook({
      cells: [cell({ status: "UNGRADED" })],
      categories: [],
      missingPolicy: "exclude",
    });
    expect(result.totalPercent).toBeNull();
  });
});

describe("attendance calculation", () => {
  it("present + half late over counted, excused excluded", () => {
    const s = summarizeAttendance([
      "PRESENT", "PRESENT", "LATE", "ABSENT", "EXCUSED", "NOT_RECORDED",
    ]);
    expect(s.counted).toBe(4);
    expect(s.percent).toBe(62.5);
    expect(s.excused).toBe(1);
  });

  it("no counted records means null percent", () => {
    expect(summarizeAttendance(["EXCUSED"]).percent).toBeNull();
    expect(summarizeAttendance([]).percent).toBeNull();
  });
});

describe("submission window", () => {
  const base = {
    status: "PUBLISHED",
    opensAt: new Date("2026-12-01T00:00:00Z"),
    dueAt: new Date("2026-12-10T00:00:00Z"),
    closesAt: new Date("2026-12-17T00:00:00Z"),
  };
  it("on time, late accepted, late rejected, closed, draft", () => {
    expect(
      submissionDecision({
        ...base, latePolicy: "ACCEPT_LATE",
        now: new Date("2026-12-09T00:00:00Z"),
      }),
    ).toEqual({ ok: true, isLate: false });
    expect(
      submissionDecision({
        ...base, latePolicy: "ACCEPT_WITH_PENALTY",
        now: new Date("2026-12-12T00:00:00Z"),
      }),
    ).toEqual({ ok: true, isLate: true });
    const rejected = submissionDecision({
      ...base, latePolicy: "REJECT_LATE",
      now: new Date("2026-12-12T00:00:00Z"),
    });
    expect(rejected.ok).toBe(false);
    const closed = submissionDecision({
      ...base, latePolicy: "ACCEPT_LATE",
      now: new Date("2026-12-20T00:00:00Z"),
    });
    expect(closed.ok).toBe(false);
    const draft = submissionDecision({
      ...base, status: "DRAFT", latePolicy: "ACCEPT_LATE",
      now: new Date("2026-12-09T00:00:00Z"),
    });
    expect(draft.ok).toBe(false);
  });
});

describe("bulk enrollment CSV", () => {
  it("parses quoted fields and header mapping", () => {
    expect(parseCsvLine('a@x.com,"Doe, Jane",STUDENT')).toEqual([
      "a@x.com", "Doe, Jane", "STUDENT",
    ]);
    const { rows, errors } = parseBulkCsv(
      "email,name,role,cohortCode\na@example.com,Ann,STUDENT,CSE-2026-A\nb@example.com,Bob,,CSE-2026-A\n",
    );
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[1].role).toBe("STUDENT");
    expect(rows[0].cohortCode).toBe("CSE-2026-A");
  });

  it("rejects missing email header and empty csv", () => {
    expect(parseBulkCsv("name,role\nAnn,STUDENT").errors[0].code).toBe("CSV_HEADER");
    expect(parseBulkCsv("").errors[0].code).toBe("CSV_EMPTY");
  });

  it("validates emails, roles and duplicates per row", () => {
    const { rows } = parseBulkCsv(
      [
        "email,role,cohortCode",
        "good@example.com,STUDENT,A",
        "not-an-email,STUDENT,A",
        "x@example.com,WIZARD,A",
        "good@example.com,STUDENT,A",
        "good@example.com,STUDENT,B",
      ].join("\n"),
    );
    const { valid, errors } = validateBulkRows(rows);
    expect(valid.map((r) => r.email)).toEqual([
      "good@example.com", "good@example.com",
    ]);
    expect(errors.map((e) => e.code)).toEqual([
      "INVALID_EMAIL", "INVALID_ROLE", "DUPLICATE_ROW",
    ]);
  });

  it("csv export cells are formula-injection safe", () => {
    expect(csvCell("=2+2")).toBe("\"'=2+2\"");
    expect(csvCell("+cmd")).toBe("\"'+cmd\"");
    expect(csvCell("normal")).toBe("\"normal\"");
  });
});

describe("settings defaults", () => {
  it("fills defaults and clamps thresholds", () => {
    const s = settingsWithDefaults({
      completionThresholds: { gradePercent: 150 },
      smallGroupThreshold: 0,
    });
    expect(s.gradeReleasePolicy).toBe("manual");
    expect(s.missingGradePolicy).toBe("exclude");
    expect(s.completionThresholds.gradePercent).toBe(100);
    expect(s.completionThresholds.curriculumPercent).toBe(80);
    expect(s.smallGroupThreshold).toBe(5);
  });
});

describe("ICS export", () => {
  it("emits CRLF calendar with escaped text and UTC stamps", () => {
    const ics = buildIcs({
      calendarName: "CSE; A",
      now: new Date("2026-12-24T10:00:00Z"),
      events: [
        {
          id: "e1", title: "Exam, Part 1", description: "Line1\nLine2",
          location: "Hall A",
          startsAt: new Date("2026-12-25T09:00:00Z"),
          endsAt: new Date("2026-12-25T12:00:00Z"),
          status: "SCHEDULED",
        },
      ],
    });
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("X-WR-CALNAME:CSE\\; A");
    expect(ics).toContain("SUMMARY:Exam\\, Part 1");
    expect(ics).toContain("DTSTART:20261225T090000Z");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
});

function ctx(partial: Partial<InstitutionContext>): InstitutionContext {
  return {
    organizationId: "org1",
    userId: "user1",
    memberId: "m1",
    orgStatus: "active",
    isDemo: false,
    capabilities: ["EDUCATIONAL_INSTITUTION"],
    profileId: "p1",
    settings: settingsWithDefaults({}),
    grants: [],
    cohortRoles: new Map(),
    institutionRole: null,
    maxRank: 0,
    ...partial,
  };
}

describe("scoped authorization (service can())", () => {
  it("student institution grant never opens another cohort", () => {
    const student = ctx({
      grants: [{ role: "STUDENT", scopeType: "INSTITUTION", scopeId: "" }],
      cohortRoles: new Map([["cohort-a", "STUDENT"]]),
    });
    expect(
      can(student, "institution.cohorts.read", { cohortId: "cohort-a" }),
    ).toBe(true);
    expect(
      can(student, "institution.cohorts.read", { cohortId: "cohort-b" }),
    ).toBe(false);
    expect(
      can(student, "institution.discussions.read", { cohortId: "cohort-b" }),
    ).toBe(false);
  });

  it("department head scope matches cohort department only", () => {
    const head = ctx({
      grants: [
        { role: "DEPARTMENT_HEAD", scopeType: "DEPARTMENT", scopeId: "cse" },
      ],
    });
    expect(
      can(head, "institution.grades.read", {
        cohortId: "c1", cohortDepartmentId: "cse",
      }),
    ).toBe(true);
    expect(
      can(head, "institution.grades.read", {
        cohortId: "c2", cohortDepartmentId: "ece",
      }),
    ).toBe(false);
  });

  it("own permissions require the actor's own record", () => {
    const student = ctx({
      grants: [{ role: "STUDENT", scopeType: "INSTITUTION", scopeId: "" }],
      cohortRoles: new Map([["cohort-a", "STUDENT"]]),
    });
    expect(
      can(student, "institution.grades.read.own", {
        cohortId: "cohort-a", studentId: "user1",
      }),
    ).toBe(true);
    expect(
      can(student, "institution.grades.read.own", {
        cohortId: "cohort-a", studentId: "someone-else",
      }),
    ).toBe(false);
  });

  it("instructor cohort membership grants cohort staff permissions", () => {
    const instructor = ctx({
      cohortRoles: new Map([["cohort-a", "INSTRUCTOR"]]),
    });
    expect(
      can(instructor, "institution.grades.write", { cohortId: "cohort-a" }),
    ).toBe(true);
    expect(
      can(instructor, "institution.grades.write", { cohortId: "cohort-b" }),
    ).toBe(false);
    expect(can(instructor, "institution.members.manage")).toBe(false);
  });
});

describe("cohort thread privacy predicates (B12 core)", () => {
  const cohortThread = {
    status: "published", restricted: false,
    authorId: "author1", cohortId: "cohort-a",
  };
  it("cohort threads are never publicly listable", () => {
    expect(isPubliclyListable(cohortThread)).toBe(false);
    expect(
      isPubliclyListable({ ...cohortThread, cohortId: null }),
    ).toBe(true);
  });
  it("core read: author/moderator only (route adds cohort members)", () => {
    expect(canReadThread(cohortThread, "author1", false)).toBe(true);
    expect(canReadThread(cohortThread, "other", false)).toBe(false);
    expect(canReadThread(cohortThread, null, false)).toBe(false);
    expect(canReadThread(cohortThread, "other", true)).toBe(true);
  });
});
