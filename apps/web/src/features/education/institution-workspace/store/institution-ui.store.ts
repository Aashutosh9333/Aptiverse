"use client";
// P37 institution workspace store. Zustand holds UI state + the
// hydrated view models (server state itself lives in TanStack Query;
// useInstitutionSync hydrates these arrays from query data). The store
// starts EMPTY — never seeded with sample data. Guests get the labelled
// demo preview seeded explicitly by the sync hook (mode "demo");
// authenticated users get live API data (mode "live") or an honest
// error/permission-denied state. Store actions dispatch to the API in
// live mode (no optimistic member/grade changes; scoped query
// invalidation refetches) and mutate locally only in demo mode.
import { create } from "zustand";
import { ApiError } from "@/lib/api";
import { DEFAULT_MATRIX } from "../../shared/permissions/institution-roles";
import type { InstitutionRoleId, PermissionMatrix } from "../../shared/types/education.types";
import { institutionsApi, type AuditEntryDto, type InvitationDto, type ProgramDto, type ResourceDto, type TermDto } from "../../shared/services/institutions.api";
import { EMPTY_KPIS, UI_ROLE_TO_API, type ActivityPoint, type InstitutionKpis } from "../../shared/services/institutions.adapters";
import { invalidateInstitution } from "../../shared/hooks/query-registry";
import type { AcademicEvent, ActivityItem, Announcement, Assessment, AttentionItem, Cohort, CurriculumAssignment, Department, Institution, InstitutionSettingsState, InstitutionView, Instructor, Member, PlacementOutcome, ProjectAssignment, ReportJob, ResearchAssignment, ReviewItem, SkillCoverage, Student } from "../types/institution.types";

export type DrawerKind = "create-cohort" | "student-detail" | "instructor-detail" | "department-detail" | "assign-path" | "assign-project" | "assign-research" | "assessment-editor" | "assessment-assign" | "announcement-editor" | "event" | "member-detail" | "report-export" | null;
export type DialogKind = "invite-students" | "invite-instructor" | "bulk-import" | "create-department" | "invite-members" | null;
export type EducationMode = "loading" | "demo" | "live" | "denied" | "error";
export type MemberView = Member & { apiRole?: string; userId?: string };

interface InstitutionState {
  orgId: string; view: InstitutionView; drawer: DrawerKind; dialog: DialogKind;
  selectedStudentId: string | null; selectedInstructorId: string | null; selectedDepartmentId: string | null; selectedMemberId: string | null; selectedEventId: string | null;
  loading: boolean; error: string | null; toast: string | null; currentRole: InstitutionRoleId;
  mode: EducationMode; myApiRole: string | null; signInPrompt: boolean;
  institution: Institution | null; kpis: InstitutionKpis;
  activity: ActivityPoint[]; activityByRange: Record<string, ActivityPoint[]>;
  outcomes: { completed: number; inProgress: number; notStarted: number; paused: number };
  skills: SkillCoverage[]; attention: AttentionItem[]; activityFeed: ActivityItem[];
  students: Student[]; instructors: Instructor[]; departments: Department[]; cohorts: Cohort[];
  curriculum: CurriculumAssignment[]; projects: ProjectAssignment[]; assessments: Assessment[]; reviews: ReviewItem[];
  research: ResearchAssignment[]; announcements: Announcement[]; events: AcademicEvent[]; members: MemberView[];
  placements: PlacementOutcome[]; reports: ReportJob[]; matrix: PermissionMatrix; settings: InstitutionSettingsState;
  programs: ProgramDto[]; terms: TermDto[]; resources: ResourceDto[];
  audit: AuditEntryDto[]; invitations: InvitationDto[];
  verification: Record<string, unknown> | null; researchGated: boolean;
  setOrgId: (id: string) => void; setView: (v: InstitutionView) => void;
  openDrawer: (d: DrawerKind, id?: string) => void; closeDrawer: () => void;
  openDialog: (d: DialogKind) => void; closeDialog: () => void;
  setLoading: (b: boolean) => void; setError: (e: string | null) => void; showToast: (t: string) => void;
  setCurrentRole: (r: InstitutionRoleId) => void;
  hydrate: (patch: Partial<InstitutionState>) => void;
  resetTenant: (orgId: string) => void;
  addStudents: (s: Student[]) => void; updateStudentStatus: (id: string, status: Student["status"]) => void;
  addInstructor: (i: Instructor) => void; addDepartment: (d: Department) => void; addCohort: (c: Cohort) => void;
  addCurriculum: (c: CurriculumAssignment) => void; publishCurriculum: (id: string) => void;
  addProject: (p: ProjectAssignment) => void; addAssessment: (a: Assessment) => void; publishAssessment: (id: string) => void;
  decideReview: (id: string, status: ReviewItem["status"]) => void;
  addResearch: (r: ResearchAssignment) => void; addAnnouncement: (a: Announcement) => void;
  addEvent: (e: AcademicEvent) => void; addMembers: (m: Member[]) => void; updateMemberRole: (id: string, roleId: InstitutionRoleId) => void;
  removeMember: (id: string) => void;
  togglePermission: (role: InstitutionRoleId, permission: PermissionMatrix[InstitutionRoleId][number]) => void;
  addReport: (r: ReportJob) => void; completeReport: (id: string) => void;
  updateSettings: (s: Partial<InstitutionSettingsState>) => void;
  saveSettings: () => void;
}
let seq = 100;
const nextId = (prefix: string) => `${prefix}-${++seq}`;
export { nextId };

const EMPTY_SETTINGS: InstitutionSettingsState = { name: "", city: "", academicYear: "", semester: "", invitePolicy: "", dataRetention: "", studentVisibility: "", brandColor: "" };

export function emptyInstitutionTenant(): Partial<InstitutionState> {
  return {
    institution: null, kpis: EMPTY_KPIS, activity: [], activityByRange: {},
    outcomes: { completed: 0, inProgress: 0, notStarted: 0, paused: 0 },
    skills: [], attention: [], activityFeed: [],
    students: [], instructors: [], departments: [], cohorts: [], curriculum: [],
    projects: [], assessments: [], reviews: [], research: [], announcements: [],
    events: [], members: [], placements: [], reports: [], settings: EMPTY_SETTINGS,
    programs: [], terms: [], resources: [], audit: [], invitations: [],
    verification: null, researchGated: false, myApiRole: null,
    drawer: null, dialog: null, selectedStudentId: null, selectedInstructorId: null,
    selectedDepartmentId: null, selectedMemberId: null, selectedEventId: null,
  };
}

export const useInstitutionStore = create<InstitutionState>((set, get) => {
  const toastError = (e: unknown) => {
    if (e instanceof ApiError && e.isUnauthorized) { set({ signInPrompt: true }); return; }
    get().showToast(e instanceof Error ? e.message : "Something went wrong. Please retry.");
  };
  /** Run a live mutation, then invalidate scoped queries. No optimistic writes. */
  const live = (fn: (orgId: string) => Promise<unknown>, success?: string) => {
    const { orgId } = get();
    void fn(orgId)
      .then(() => { invalidateInstitution(orgId); if (success) get().showToast(success); })
      .catch(toastError);
  };
  const gated = (what: string) =>
    get().showToast(`${what} is not part of the live institution workspace yet — nothing was saved.`);

  return {
    orgId: "", view: "overview", drawer: null, dialog: null,
    selectedStudentId: null, selectedInstructorId: null, selectedDepartmentId: null, selectedMemberId: null, selectedEventId: null,
    loading: true, error: null, toast: null, currentRole: "administrator",
    mode: "loading", myApiRole: null, signInPrompt: false,
    institution: null, kpis: EMPTY_KPIS, activity: [], activityByRange: {},
    outcomes: { completed: 0, inProgress: 0, notStarted: 0, paused: 0 },
    skills: [], attention: [], activityFeed: [],
    students: [], instructors: [], departments: [], cohorts: [], curriculum: [],
    projects: [], assessments: [], reviews: [], research: [], announcements: [],
    events: [], members: [], placements: [], reports: [], matrix: DEFAULT_MATRIX,
    settings: EMPTY_SETTINGS,
    programs: [], terms: [], resources: [], audit: [], invitations: [],
    verification: null, researchGated: false,
    setOrgId: (orgId) => { if (get().orgId !== orgId) set({ orgId, ...emptyInstitutionTenant(), mode: "loading", loading: true, error: null }); },
    setView: (view) => set({ view, drawer: null }),
    openDrawer: (drawer, id) => set((s) => ({
      drawer,
      selectedStudentId: drawer === "student-detail" ? id ?? s.selectedStudentId : s.selectedStudentId,
      selectedInstructorId: drawer === "instructor-detail" ? id ?? s.selectedInstructorId : s.selectedInstructorId,
      selectedDepartmentId: drawer === "department-detail" ? id ?? s.selectedDepartmentId : s.selectedDepartmentId,
      selectedMemberId: drawer === "member-detail" ? id ?? s.selectedMemberId : s.selectedMemberId,
      selectedEventId: drawer === "event" ? id ?? null : s.selectedEventId,
    })),
    closeDrawer: () => set({ drawer: null }),
    openDialog: (dialog) => set({ dialog }),
    closeDialog: () => set({ dialog: null }),
    setLoading: (loading) => set({ loading }),
    setError: (error) => set({ error }),
    showToast: (toast) => { set({ toast }); setTimeout(() => set((s) => (s.toast === toast ? { toast: null } : s)), 3500); },
    setCurrentRole: (currentRole) => { if (get().mode === "demo") set({ currentRole }); },
    hydrate: (patch) => set(patch),
    resetTenant: (orgId) => set({ orgId, ...emptyInstitutionTenant() }),

    addStudents: (rows) => {
      if (get().mode !== "live") { set((s) => ({ students: [...rows, ...s.students] })); return; }
      live(async (orgId) => {
        for (const r of rows) {
          await institutionsApi.invite(orgId, {
            email: r.email, role: "STUDENT",
            ...(r.departmentId ? { departmentId: r.departmentId } : {}),
          });
        }
      });
    },
    updateStudentStatus: (id, status) => {
      if (get().mode !== "live") { set((s) => ({ students: s.students.map((x) => (x.id === id ? { ...x, status } : x)) })); return; }
      live((orgId) => institutionsApi.updateMember(orgId, id, { status: status === "Paused" ? "suspended" : "active" }));
    },
    addInstructor: (i) => {
      if (get().mode !== "live") { set((s) => ({ instructors: [i, ...s.instructors] })); return; }
      live((orgId) => institutionsApi.invite(orgId, {
        email: i.email, role: "INSTRUCTOR",
        ...(i.departmentId ? { departmentId: i.departmentId } : {}),
      }));
    },
    addDepartment: (d) => {
      if (get().mode !== "live") { set((s) => ({ departments: [...s.departments, d] })); return; }
      live((orgId) => institutionsApi.createDepartment(orgId, { name: d.name, code: d.code }));
    },
    addCohort: (c) => {
      if (get().mode !== "live") { set((s) => ({ cohorts: [c, ...s.cohorts] })); return; }
      live((orgId) => institutionsApi.createCohort(orgId, {
        name: c.name, code: c.code,
        ...(c.program ? { description: c.program } : {}),
        ...(c.capacity ? { capacity: c.capacity } : {}),
        ...(c.departmentId ? { departmentId: c.departmentId } : {}),
      }));
    },
    addCurriculum: (c) => {
      if (get().mode !== "live") { set((s) => ({ curriculum: [c, ...s.curriculum] })); return; }
      // Curriculum items reference catalogue entries (kind + refId);
      // assignment happens from the drawer with a catalogue reference.
      get().showToast("Assign curriculum from the cohort Curriculum tab with a catalogue reference.");
    },
    publishCurriculum: (id) => {
      if (get().mode !== "live") { set((s) => ({ curriculum: s.curriculum.map((x) => (x.id === id ? { ...x, status: "Published" } : x)) })); return; }
      get().showToast("Curriculum items are live once assigned — there is no separate publish step.");
    },
    addProject: (p) => { if (get().mode === "live") gated("Engineering project assignment"); else set((s) => ({ projects: [p, ...s.projects] })); },
    addAssessment: (a) => { if (get().mode === "live") gated("Assessment authoring"); else set((s) => ({ assessments: [a, ...s.assessments] })); },
    publishAssessment: (id) => {
      if (get().mode === "live") { gated("Assessment publishing"); return; }
      set((s) => ({ assessments: s.assessments.map((x) => (x.id === id ? { ...x, status: "Published" } : x)) }));
    },
    decideReview: (id, status) => {
      if (get().mode === "live") { gated("Engineering review decisions"); return; }
      set((s) => ({ reviews: s.reviews.map((x) => (x.id === id ? { ...x, status } : x)) }));
    },
    addResearch: (r) => {
      if (get().mode === "live") { get().showToast("Use New collection in Research Resources to create a live research collection."); return; }
      set((s) => ({ research: [r, ...s.research] }));
    },
    addAnnouncement: (a) => {
      if (get().mode === "live") { get().showToast("Announcements are cohort-scoped — publish from a cohort's Announcements."); return; }
      set((s) => ({ announcements: [a, ...s.announcements] }));
    },
    addEvent: (e) => {
      if (get().mode === "live") {
        const parsed = new Date(e.date);
        if (Number.isNaN(parsed.getTime())) { get().showToast("Use a valid date for the event."); return; }
        const type = e.kind === "Holiday" ? "HOLIDAY" : e.kind === "Assessment" ? "EXAM" : e.kind === "Deadline" ? "DEADLINE" : "OTHER";
        live((orgId) => institutionsApi.createInstitutionEvent(orgId, {
          type, title: e.title,
          startsAt: parsed.toISOString(),
          endsAt: new Date(parsed.getTime() + 3600_000).toISOString(),
        }), "Calendar event added.");
        return;
      }
      set((s) => ({ events: [...s.events, e] }));
    },
    addMembers: (rows) => {
      if (get().mode !== "live") { set((s) => ({ members: [...rows, ...s.members] })); return; }
      live(async (orgId) => {
        for (const m of rows) {
          await institutionsApi.invite(orgId, { email: m.email, role: UI_ROLE_TO_API[m.roleId] });
        }
      });
    },
    updateMemberRole: (id, roleId) => {
      if (get().mode !== "live") { set((s) => ({ members: s.members.map((x) => (x.id === id ? { ...x, roleId } : x)) })); return; }
      // No optimistic role change: the select reflects the server value
      // again after invalidation/refetch.
      live((orgId) => institutionsApi.updateMember(orgId, id, { role: UI_ROLE_TO_API[roleId] }));
    },
    removeMember: (id) => {
      if (get().mode !== "live") { set((s) => ({ members: s.members.filter((x) => x.id !== id), drawer: null })); return; }
      live((orgId) => institutionsApi.removeMember(orgId, id), "Member removed.");
      set({ drawer: null });
    },
    togglePermission: (role, permission) => {
      if (get().mode === "live") { get().showToast("Permissions are defined by server institution roles — the matrix is read-only here."); return; }
      set((s) => {
        const current = s.matrix[role] ?? [];
        const next = current.includes(permission) ? current.filter((p) => p !== permission) : [...current, permission];
        return { matrix: { ...s.matrix, [role]: next } };
      });
    },
    addReport: (r) => set((s) => ({ reports: [r, ...s.reports] })),
    completeReport: (id) => set((s) => ({ reports: s.reports.map((x) => (x.id === id ? { ...x, status: "Completed" } : x)) })),
    updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
    saveSettings: () => {
      const { mode, settings } = get();
      if (mode !== "live") { get().showToast("Settings saved (demo preview)."); return; }
      live(async (orgId) => {
        if (settings.name || settings.city) {
          await institutionsApi.updateInstitution(orgId, {
            ...(settings.name ? { name: settings.name } : {}),
            ...(settings.city ? { location: settings.city } : {}),
          });
        }
        // Backend settings schema is strict; only these fields exist.
        // Remaining UI fields (year/semester/retention/visibility/
        // brand) have no backend field yet and are not sent.
        const s = settings as unknown as Record<string, unknown>;
        const body: Record<string, unknown> = {};
        if (s.gradeReleasePolicy === "manual" || s.gradeReleasePolicy === "auto") body.gradeReleasePolicy = s.gradeReleasePolicy;
        if (s.missingGradePolicy === "exclude" || s.missingGradePolicy === "zero") body.missingGradePolicy = s.missingGradePolicy;
        if (typeof s.attendanceRequired === "boolean") body.attendanceRequired = s.attendanceRequired;
        if (s.completionThresholds && typeof s.completionThresholds === "object") body.completionThresholds = s.completionThresholds;
        if (Object.keys(body).length > 0) await institutionsApi.updateSettings(orgId, body);
      }, "Settings saved.");
    },
  };
});
