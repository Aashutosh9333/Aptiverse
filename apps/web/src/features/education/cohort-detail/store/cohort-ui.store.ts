"use client";
// P38 cohort detail store. Zustand holds UI state + hydrated view
// models (server state lives in TanStack Query; useCohortSync hydrates
// from query data). Starts EMPTY — guests get the labelled demo preview
// seeded explicitly by the sync hook (mode "demo"); authenticated users
// get live API data or an honest error/permission-denied state. Actions
// dispatch to the API in live mode with scoped invalidation and no
// optimistic grade/member changes; demo mode mutates locally only.
import { create } from "zustand";
import { ApiError } from "@/lib/api";
import { institutionsApi, type AttendanceSessionDto, type ResourceDto } from "../../shared/services/institutions.api";
import type { GradebookView } from "../../shared/services/institutions.adapters";
import { invalidateCohort } from "../../shared/hooks/query-registry";
import type { EducationMode } from "../../institution-workspace/store/institution-ui.store";
import type { Announcement, Assessment, Assignment, CohortEvent, CohortInfo, CohortTab, DiscussionPost, Phase, Project, ResearchAssignment, ReviewItem, Student, Submission, SupportPlan, Team, TeachingMember } from "../types/cohort.types";

type ViewState = "ready" | "loading" | "empty" | "error";
export interface CohortStudentView extends Student { userId?: string; apiRole?: string }
export interface SubmissionView extends Submission { gradeId?: string; gradeStatus?: string }

interface State {
  orgId: string; cohortId: string; mode: EducationMode; myApiRole: string | null;
  signInPrompt: boolean; error: string | null;
  info: CohortInfo | null; phases: Phase[]; teachingTeam: TeachingMember[];
  activity: { week: string; active: number; done: number }[];
  distribution: { band: string; count: number }[];
  techCoverage: { tech: string; coverage: number; evidence: number }[];
  gradebook: GradebookView;
  attendanceSessions: AttendanceSessionDto[];
  attendanceSummary: Record<string, unknown> | null;
  completion: Record<string, unknown> | null;
  resources: ResourceDto[];
  myProgress: Record<string, unknown> | null;
  tab: CohortTab; roleView: "staff" | "student"; viewState: ViewState; toast: string | null; archived: boolean;
  students: CohortStudentView[]; assignments: Assignment[]; submissions: SubmissionView[]; teams: Team[]; projects: Project[]; assessments: Assessment[]; reviews: ReviewItem[]; research: ResearchAssignment[]; events: CohortEvent[]; announcements: Announcement[]; supportPlans: SupportPlan[]; discussions: DiscussionPost[];
  grades: Record<string, number>; gradeRevisions: { student: string; assessment: string; from: number; to: number; reason: string }[]; gradesPublished: boolean;
  studentId: string | null; assignmentId: string | null; submissionsFor: string | null; assessmentId: string | null; evaluationId: string | null; supportStudentId: string | null; eventId: string | null;
  addStudentsOpen: boolean; assignCurriculumOpen: boolean; createAssignmentOpen: boolean; createTeamOpen: boolean; teachingTeamOpen: boolean; announcementsOpen: boolean; exportOpen: boolean; editCohortOpen: boolean; assignResearchOpen: boolean; reviewAssignId: string | null;
  set: (p: Partial<State>) => void; notify: (m: string) => void;
  hydrate: (patch: Partial<State>) => void;
  resetTenant: (orgId: string, cohortId: string) => void;
  addStudent: (name: string, email: string) => void; addAssignment: (a: Omit<Assignment, "id" | "submitted" | "total">) => void; extendDeadline: (id: string, due: string) => void;
  gradeSubmission: (id: string, grade: number, feedback: string) => void; createTeam: (t: Omit<Team, "id" | "members" | "milestone" | "progress">, members: string[]) => void;
  saveAssessment: (a: Assessment) => void; setGrade: (key: string, student: string, assessment: string, value: number) => void; assignReview: (id: string, reviewer: string) => void;
  addAnnouncement: (a: Omit<Announcement, "id">) => void; addEvent: (e: Omit<CohortEvent, "id">) => void; saveSupportPlan: (p: Omit<SupportPlan, "id" | "followUps">) => void;
  addFollowUp: (planId: string, note: string) => void; addDiscussion: (title: string, body: string) => void; assignResearch: (paper: string, venue: string, due: string) => void;
  publishGrades: () => void; archiveCohort: (archived: boolean) => void;
  updateCohortDetails: (name: string, capacity: number) => void;
  removeStudent: (memberId: string) => void; inviteTeaching: (email: string) => void;
  assignCurriculum: (path: string, version: string) => void;
  submitAssignment: (assignmentId: string, input: { body?: string; repoUrl?: string }) => void;
}
let seq = 100; const nid = (p: string) => `${p}-${++seq}`;

export function emptyCohortTenant(): Partial<State> {
  return {
    info: null, phases: [], teachingTeam: [], activity: [], distribution: [],
    techCoverage: [], gradebook: { assignments: [], rows: [] },
    attendanceSessions: [], attendanceSummary: null, completion: null,
    resources: [], myProgress: null, myApiRole: null, archived: false,
    students: [], assignments: [], submissions: [], teams: [], projects: [],
    assessments: [], reviews: [], research: [], events: [], announcements: [],
    supportPlans: [], discussions: [], grades: {}, gradeRevisions: [],
    gradesPublished: false, error: null,
  };
}

export const useCohortStore = create<State>((set, get) => {
  const toastError = (e: unknown) => {
    if (e instanceof ApiError && e.isUnauthorized) { set({ signInPrompt: true }); return; }
    get().notify(e instanceof Error ? e.message : "Something went wrong. Please retry.");
  };
  const live = (fn: () => Promise<unknown>, success?: string) => {
    void fn()
      .then(() => { invalidateCohort(get().cohortId); if (success) get().notify(success); })
      .catch(toastError);
  };
  const gated = (what: string) =>
    get().notify(`${what} is not part of the live cohort workspace yet — nothing was saved.`);
  const isLive = () => get().mode === "live";

  return {
    orgId: "", cohortId: "", mode: "loading", myApiRole: null, signInPrompt: false, error: null,
    info: null, phases: [], teachingTeam: [], activity: [], distribution: [], techCoverage: [],
    gradebook: { assignments: [], rows: [] }, attendanceSessions: [], attendanceSummary: null,
    completion: null, resources: [], myProgress: null,
    tab: "overview", roleView: "staff", viewState: "loading", toast: null, archived: false,
    students: [], assignments: [], submissions: [], teams: [], projects: [], assessments: [],
    reviews: [], research: [], events: [], announcements: [], supportPlans: [], discussions: [],
    grades: {}, gradeRevisions: [], gradesPublished: false,
    studentId: null, assignmentId: null, submissionsFor: null, assessmentId: null, evaluationId: null, supportStudentId: null, eventId: null,
    addStudentsOpen: false, assignCurriculumOpen: false, createAssignmentOpen: false, createTeamOpen: false, teachingTeamOpen: false, announcementsOpen: false, exportOpen: false, editCohortOpen: false, assignResearchOpen: false, reviewAssignId: null,
    set: (p) => set(p), notify: (toast) => set({ toast }),
    hydrate: (patch) => set(patch),
    resetTenant: (orgId, cohortId) => set({ orgId, cohortId, ...emptyCohortTenant(), mode: "loading", viewState: "loading" }),

    addStudent: (name, email) => {
      if (!isLive()) {
        set((s) => ({ students: [...s.students, { id: nid("stu"), name, email, roll: `CSE27-${String(s.students.length + 1).padStart(3, "0")}`, progress: 0, assignments: 0, projects: 0, evidence: 0, attendance: 0, status: "Invited", lastActive: "—", team: "Unassigned" }] }));
        get().notify(`Invitation sent to ${email} (demo preview).`);
        return;
      }
      const { orgId, cohortId } = get();
      live(() => institutionsApi.invite(orgId, { email, role: "STUDENT", cohortId }), `Invitation sent to ${email}.`);
    },
    addAssignment: (a) => {
      if (!isLive()) {
        set((s) => ({ assignments: [{ ...a, id: nid("asg"), submitted: 0, total: s.students.length }, ...s.assignments] }));
        get().notify("Assignment created (demo preview).");
        return;
      }
      const { cohortId } = get();
      const due = new Date(a.due);
      const typeMap: Record<string, string> = { Coding: "ASSIGNMENT", Lab: "LAB", Report: "ASSIGNMENT", "Project checkpoint": "PROJECT", Proposal: "OTHER" };
      live(async () => {
        const created = await institutionsApi.createAssignment(cohortId, {
          title: a.title, type: typeMap[a.type] ?? "ASSIGNMENT",
          instructions: a.instructions, maxPoints: a.points,
          ...(Number.isNaN(due.getTime()) ? {} : { dueAt: due.toISOString() }),
        });
        if (a.status === "Published" && created?.id) await institutionsApi.publishAssignment(created.id);
      }, "Assignment created.");
    },
    extendDeadline: (id, due) => {
      if (!isLive()) {
        set((s) => ({ assignments: s.assignments.map((a) => (a.id === id ? { ...a, due } : a)) }));
        get().notify(`Deadline extended to ${due}; revision logged (demo preview).`);
        return;
      }
      const parsed = new Date(due);
      if (Number.isNaN(parsed.getTime())) { get().notify("Use a valid date, e.g. Jan 20, 2027."); return; }
      live(() => institutionsApi.updateAssignment(id, { dueAt: parsed.toISOString() }),
        `Deadline extended to ${due}.`);
    },
    gradeSubmission: (id, grade, feedback) => {
      if (!isLive()) {
        set((s) => ({ submissions: s.submissions.map((x) => (x.id === id ? { ...x, status: "Graded", grade, feedback } : x)) }));
        get().notify("Submission graded with feedback (demo preview).");
        return;
      }
      // No optimistic grade change: refetch after the server confirms.
      live(() => institutionsApi.gradeSubmission(id, { pointsAwarded: grade, feedback, status: "GRADED" }), "Grade saved as draft.");
    },
    createTeam: (t, members) => {
      if (isLive()) { gated("Team projects"); return; }
      set((s) => ({ teams: [...s.teams, { ...t, id: nid("team"), members, milestone: "Kickoff", progress: 0 }] }));
      get().notify(`${t.name} created (demo preview).`);
    },
    saveAssessment: (a) => {
      if (isLive()) { gated("Assessment authoring"); return; }
      set((s) => ({ assessments: s.assessments.some((x) => x.id === a.id) ? s.assessments.map((x) => (x.id === a.id ? a : x)) : [a, ...s.assessments] }));
      get().notify("Assessment saved (demo preview).");
    },
    setGrade: (key, student, assessment, value) => {
      if (!isLive()) {
        const from = get().grades[key] ?? 0;
        set((s) => ({ grades: { ...s.grades, [key]: value }, gradeRevisions: [{ student, assessment, from, to: value, reason: "Manual gradebook edit" }, ...s.gradeRevisions] }));
        return;
      }
      const [studentId, assignmentId] = key.split(":");
      const cell = get().gradebook.rows.find((r) => r.studentId === studentId)?.cells[assignmentId];
      if (!cell?.gradeId) {
        get().notify("Grade this student from the assignment submissions list first.");
        return;
      }
      const reason = window.prompt(
        cell.status === "released"
          ? `Revise released grade for ${student} (${assessment}) to ${value}. Reason for revision:`
          : `Change draft grade for ${student} (${assessment}) to ${value}. Reason:`,
      );
      if (!reason || reason.trim().length < 3) { get().notify("Grade change cancelled — a reason is required."); return; }
      live(() => institutionsApi.reviseGrade(cell.gradeId!, { pointsAwarded: value, reason: reason.trim() }),
        cell.status === "released" ? "Grade revised." : "Draft grade updated.");
    },
    assignReview: (id, reviewer) => {
      if (isLive()) { gated("Engineering review assignment"); return; }
      set((s) => ({ reviews: s.reviews.map((r) => (r.id === id ? { ...r, reviewer, status: "In review" } : r)) }));
      get().notify(`Review assigned to ${reviewer} (demo preview).`);
    },
    addAnnouncement: (a) => {
      if (!isLive()) {
        set((s) => ({ announcements: [{ ...a, id: nid("ann") }, ...s.announcements] }));
        get().notify("Announcement saved (demo preview).");
        return;
      }
      live(() => institutionsApi.createAnnouncement(get().cohortId, {
        title: a.title, content: a.body,
        status: a.status === "Published" ? "PUBLISHED" : "DRAFT",
      }), "Announcement saved.");
    },
    addEvent: (e) => {
      if (!isLive()) {
        set((s) => ({ events: [...s.events, { ...e, id: nid("evt") }] }));
        get().notify("Calendar event added (demo preview).");
        return;
      }
      const parsed = new Date(e.date);
      if (Number.isNaN(parsed.getTime())) { get().notify("Use a valid date for the event."); return; }
      const typeMap: Record<string, string> = { Deadline: "DEADLINE", Assessment: "EXAM", Exam: "EXAM", Holiday: "HOLIDAY", Session: "CLASS", Milestone: "OTHER", Event: "OTHER" };
      live(() => institutionsApi.createEvent(get().cohortId, {
        type: typeMap[e.kind] ?? "OTHER", title: e.title, description: e.detail,
        startsAt: parsed.toISOString(),
        endsAt: new Date(parsed.getTime() + 3600_000).toISOString(),
      }), "Calendar event added.");
    },
    saveSupportPlan: (p) => {
      if (isLive()) { gated("Academic support plans"); return; }
      set((s) => ({ supportPlans: [...s.supportPlans.filter((x) => x.studentId !== p.studentId), { ...p, id: nid("sup"), followUps: [] }] }));
      get().notify("Support plan saved — visible to teaching team only (demo preview).");
    },
    addFollowUp: (planId, note) => {
      if (isLive()) { gated("Support plan follow-ups"); return; }
      set((s) => ({ supportPlans: s.supportPlans.map((p) => (p.id === planId ? { ...p, followUps: [...p.followUps, { date: "Today", note }] } : p)) }));
    },
    addDiscussion: (title, body) => {
      if (!isLive()) {
        set((s) => ({ discussions: [{ id: nid("dis"), author: "You (demo preview)", title, body, replies: 0, tag: "General", time: "Just now" }, ...s.discussions] }));
        get().notify("Discussion posted (demo preview).");
        return;
      }
      live(() => institutionsApi.createDiscussion(get().cohortId, { title, body: body.trim() || title }), "Discussion posted.");
    },
    assignResearch: (paper, venue, due) => {
      if (isLive()) { get().notify("Use New collection in the Research tab to create a live cohort collection."); return; }
      set((s) => ({ research: [{ id: nid("res"), paper, venue, due, reflections: 0, total: s.students.length, status: "Open" }, ...s.research] }));
      get().notify("Research assigned (demo preview).");
    },
    publishGrades: () => {
      if (!isLive()) { set({ gradesPublished: true }); get().notify("Grades published (demo preview)."); return; }
      const drafts = get().gradebook.rows.flatMap((r) =>
        Object.values(r.cells).filter((c) => c.status === "draft" && c.gradeId).map((c) => c.gradeId!));
      if (drafts.length === 0) { get().notify("No draft grades to release."); return; }
      live(async () => {
        for (const gradeId of drafts) await institutionsApi.releaseGrade(gradeId);
      }, `${drafts.length} grade(s) released to students.`);
    },
    archiveCohort: (archived) => {
      if (!isLive()) { set({ archived }); get().notify(archived ? "Cohort archived (demo preview)." : "Cohort restored to Active (demo preview)."); return; }
      const { orgId, cohortId } = get();
      live(() => archived
        ? institutionsApi.archiveCohort(orgId, cohortId)
        : institutionsApi.transitionCohort(orgId, cohortId, { status: "ACTIVE" }),
        archived ? "Cohort archived." : "Cohort restored to Active.");
    },
    updateCohortDetails: (name, capacity) => {
      if (!isLive()) { get().notify("Cohort details saved (demo preview)."); return; }
      const { orgId, cohortId } = get();
      live(() => institutionsApi.updateCohort(orgId, cohortId, { name, capacity }), "Cohort details saved.");
    },
    removeStudent: (memberId) => {
      if (!isLive()) {
        set((s) => ({ students: s.students.filter((x) => x.id !== memberId), studentId: null }));
        get().notify("Student removed from cohort (demo preview).");
        return;
      }
      // No optimistic removal: roster refetches after server confirms.
      live(() => institutionsApi.removeCohortMember(get().cohortId, memberId), "Student removed from cohort.");
      set({ studentId: null });
    },
    inviteTeaching: (email) => {
      if (!isLive()) { get().notify(`Teaching invitation sent to ${email} (demo preview).`); return; }
      const { orgId, cohortId } = get();
      live(() => institutionsApi.invite(orgId, { email, role: "INSTRUCTOR", cohortId }), `Teaching invitation sent to ${email}.`);
    },
    assignCurriculum: (path, version) => {
      if (!isLive()) { get().notify(`${path} ${version} assigned (demo preview).`); return; }
      get().notify("Curriculum items reference catalogue entries — use the catalogue reference in the assign drawer.");
    },
    submitAssignment: (assignmentId, input) => {
      if (!isLive()) { get().notify("Submission recorded (demo preview)."); return; }
      live(() => institutionsApi.submitAssignment(assignmentId, {
        content: {
          text: input.body ?? "",
          links: input.repoUrl ? [{ label: "Submission link", url: input.repoUrl }] : [],
        },
      }), "Assignment submitted.");
    },
  };
});
