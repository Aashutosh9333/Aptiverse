"use client";
// B14 TanStack Query layer for P37/P38. Server state lives in the query
// cache (keys scoped ['institution', orgId, ...] / ['cohort', cohortId,
// ...]); Zustand stores hold UI state + hydrated view models only.
//
// Modes: guest (no session) -> labelled demo preview seeded from
// shared/data/demo-seed; signed-in -> live API data only. Authenticated
// failures NEVER fall back to sample data: 401 -> sign-in prompt,
// 403 -> permission-denied state with cached tenant data purged,
// anything else -> error state. Switching org/cohort purges the other
// tenant's cached queries so data cannot leak across institutions.
import { useEffect, useMemo } from "react";
import {
  useMutation, useQueries, useQuery, useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { ApiError, authApi } from "@/lib/api";
import { demoCohort, demoInstitution } from "../data/demo-seed";
import {
  institutionsApi, type Dto,
} from "../services/institutions.api";
import {
  TEACHING_API_ROLES, isStaffApiRole, memberToInstructor, memberToStudent,
  num, str, toActivityFeed, toActivitySeries, toAssignment, toAttention,
  toCohort, toCohortAnnouncement, toCohortEvent, toCohortInfo,
  toCohortStudent, toCurriculumAssignment, toDepartment, toDiscussion,
  toGradebookView, toInstAnnouncement, toInstitution, toKpis, toMember,
  toOutcomes, toPhases, toSkills, toSubmission, toTeachingMember, toUiRole,
  timeAgo,
} from "../services/institutions.adapters";
import { registerEducationInvalidator } from "./query-registry";
import {
  emptyInstitutionTenant, useInstitutionStore,
} from "../../institution-workspace/store/institution-ui.store";
import {
  emptyCohortTenant, useCohortStore,
} from "../../cohort-detail/store/cohort-ui.store";
import type { PermissionMatrix } from "../types/education.types";

export const institutionKeys = {
  mine: ["institution", "mine"] as const,
  part: (orgId: string, part: string) => ["institution", orgId, part] as const,
  cohortPart: (cohortId: string, part: string) => ["cohort", cohortId, part] as const,
};

export function useEducationMe() {
  const me = useQuery({
    queryKey: ["me"], queryFn: authApi.me, retry: false, staleTime: 60_000,
  });
  return {
    user: me.data?.user ?? null,
    signedIn: Boolean(me.data?.user),
    meLoading: me.isLoading,
  };
}

const noRetryOnAuth = (failureCount: number, error: unknown) =>
  !(error instanceof ApiError && (error.status === 401 || error.status === 403))
  && failureCount < 1;

function purgeInstitution(qc: QueryClient, orgId: string) {
  qc.removeQueries({ queryKey: ["institution", orgId] });
  qc.removeQueries({ predicate: (q) => q.queryKey[0] === "cohort" });
}
function purgeOtherTenants(qc: QueryClient, orgId: string, cohortId?: string) {
  qc.removeQueries({
    predicate: (q) =>
      (q.queryKey[0] === "institution" && q.queryKey[1] !== orgId && q.queryKey[1] !== "mine")
      || (q.queryKey[0] === "cohort" && q.queryKey[1] !== cohortId),
  });
}

function useInvalidatorRegistration() {
  const qc = useQueryClient();
  useEffect(() => {
    registerEducationInvalidator((scope, id) => {
      if (scope === "institution") {
        void qc.invalidateQueries({ queryKey: ["institution", id] });
        void qc.invalidateQueries({ predicate: (q) => q.queryKey[0] === "cohort" });
      } else {
        void qc.invalidateQueries({ queryKey: ["cohort", id] });
        void qc.invalidateQueries({
          predicate: (q) => q.queryKey[0] === "institution" && q.queryKey[1] !== "mine",
        });
      }
    });
    return () => registerEducationInvalidator(null);
  }, [qc]);
  return qc;
}

export function useMyInstitutions() {
  const { signedIn } = useEducationMe();
  return useQuery({
    queryKey: institutionKeys.mine,
    queryFn: institutionsApi.myInstitutions,
    enabled: signedIn, retry: noRetryOnAuth, staleTime: 30_000,
  });
}

export function useCreateInstitution() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Dto) => institutionsApi.createInstitution(input),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: institutionKeys.mine }); },
  });
}

export function useAcceptInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => institutionsApi.acceptInvitation(token),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: institutionKeys.mine }); },
  });
}

/** Generic scoped mutation for panels (programs/terms/resources/etc.). */
export function useEducationMutation<TVars>(
  fn: (vars: TVars) => Promise<unknown>,
  scope: { orgId?: string; cohortId?: string },
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      if (scope.orgId) void qc.invalidateQueries({ queryKey: ["institution", scope.orgId] });
      if (scope.cohortId) void qc.invalidateQueries({ queryKey: ["cohort", scope.cohortId] });
    },
  });
}

// ---------------------------------------------------------------- P37
export function useInstitutionSync(orgId: string) {
  const qc = useInvalidatorRegistration();
  const { signedIn, meLoading, user } = useEducationMe();
  const enabled = signedIn && Boolean(orgId);
  const part = <T,>(name: string, fn: () => Promise<T>) =>
    useQuery({ queryKey: institutionKeys.part(orgId, name), queryFn: fn, enabled, retry: noRetryOnAuth, staleTime: 15_000 });

  const detail = part("detail", () => institutionsApi.institution(orgId));
  const overview = part("overview", () => institutionsApi.overview(orgId));
  const analytics = part("analytics", () => institutionsApi.institutionAnalytics(orgId));
  const members = part("members", () => institutionsApi.members(orgId));
  const departments = part("departments", () => institutionsApi.departments(orgId));
  const cohorts = part("cohorts", () => institutionsApi.cohorts(orgId));
  const programs = part("programs", () => institutionsApi.programs(orgId));
  const terms = part("terms", () => institutionsApi.terms(orgId));
  const invitations = part("invitations", () => institutionsApi.invitations(orgId));
  const resources = part("resources", () => institutionsApi.institutionResources(orgId));
  const settings = part("settings", () => institutionsApi.settings(orgId));
  const audit = part("audit", () => institutionsApi.audit(orgId));
  const roles = part("roles", () => institutionsApi.roles(orgId));
  const verification = part("verification", () => institutionsApi.verification(orgId));
  // B13 research read (wired); its failure must not take down the
  // workspace — the research panel renders its own error state.
  const research = useQuery({
    queryKey: institutionKeys.part(orgId, "research"),
    queryFn: () => institutionsApi.research(orgId),
    enabled, retry: false, staleTime: 60_000,
  });

  const cohortIds = useMemo(
    () => (cohorts.data ?? []).slice(0, 20).map((c) => c.id),
    [cohorts.data],
  );
  const curriculumQueries = useQueries({
    queries: cohortIds.map((cohortId) => ({
      queryKey: institutionKeys.cohortPart(cohortId, "curriculum"),
      queryFn: () => institutionsApi.curriculum(cohortId),
      enabled, retry: noRetryOnAuth, staleTime: 15_000,
    })),
  });
  const announcementQueries = useQueries({
    queries: cohortIds.map((cohortId) => ({
      queryKey: institutionKeys.cohortPart(cohortId, "announcements"),
      queryFn: () => institutionsApi.announcements(cohortId),
      enabled, retry: noRetryOnAuth, staleTime: 15_000,
    })),
  });
  const institutionEvents = useQuery({
    queryKey: institutionKeys.part(orgId, "events"),
    queryFn: () => institutionsApi.institutionEvents(orgId),
    enabled, retry: noRetryOnAuth, staleTime: 15_000,
  });
  const eventQueries = [{ data: institutionEvents.data }];
  const curriculumData = curriculumQueries.map((q) => q.data);
  const announcementData = announcementQueries.map((q) => q.data);
  const eventData = eventQueries.map((q) => q.data);
  const curriculumKey = JSON.stringify(curriculumData);
  const announcementKey = JSON.stringify(announcementData);
  const eventKey = JSON.stringify(eventData);

  // Org switch: purge other tenants' cache + reset view models.
  useEffect(() => {
    purgeOtherTenants(qc, orgId);
    useInstitutionStore.getState().setOrgId(orgId);
  }, [qc, orgId]);

  const detailError = detail.error instanceof ApiError ? detail.error : null;

  useEffect(() => {
    const store = useInstitutionStore.getState();
    if (meLoading) { store.hydrate({ mode: "loading", loading: true }); return; }
    if (!signedIn) {
      store.hydrate({
        ...emptyInstitutionTenant(), mode: "demo", loading: false, error: null,
        orgId, currentRole: store.currentRole,
        institution: demoInstitution.institution, kpis: demoInstitution.kpis,
        activityByRange: demoInstitution.activitySeries,
        activity: demoInstitution.activitySeries["30d"] ?? [],
        outcomes: demoInstitution.outcomes, skills: demoInstitution.skills,
        attention: demoInstitution.attention, activityFeed: demoInstitution.activityFeed,
        students: demoInstitution.students, instructors: demoInstitution.instructors,
        departments: demoInstitution.departments, cohorts: demoInstitution.cohorts,
        curriculum: demoInstitution.curriculum, projects: demoInstitution.projects,
        assessments: demoInstitution.assessments, reviews: demoInstitution.reviews,
        research: demoInstitution.research, announcements: demoInstitution.announcements,
        events: demoInstitution.events, members: demoInstitution.members,
        placements: demoInstitution.placements, reports: demoInstitution.reports,
        settings: demoInstitution.settings, researchGated: false,
      });
      return;
    }
    if (detailError?.status === 403 || detailError?.status === 404) {
      // Membership lost / not a member (backend returns 404): purge
      // cached tenant data.
      purgeInstitution(qc, orgId);
      store.hydrate({ ...emptyInstitutionTenant(), orgId, mode: "denied", loading: false, error: null });
      return;
    }
    if (detailError?.status === 401) {
      purgeInstitution(qc, orgId);
      void qc.invalidateQueries({ queryKey: ["me"] });
      store.hydrate({ ...emptyInstitutionTenant(), orgId, mode: "error", loading: false, signInPrompt: true, error: "Your session expired. Sign in again to open your institution." });
      return;
    }
    if (detailError) {
      store.hydrate({ mode: "error", loading: false, error: detailError.message });
      return;
    }
    if (!detail.data) { store.hydrate({ mode: "loading", loading: true }); return; }

    const memberDtos = members.data ?? [];
    const studentDtos = memberDtos.filter((m) => str(m.role) === "STUDENT");
    const instructorDtos = memberDtos.filter((m) => TEACHING_API_ROLES.includes(str(m.role)));
    const cohortViews = (cohorts.data ?? []).map(toCohort);
    const myApiRole = str(detail.data.myRole) || str(detail.data.role)
      || str(memberDtos.find((m) => str(m.userId) === user?.id || str((m.user as Dto | undefined)?.id) === user?.id)?.role)
      || null;
    const settingsDto = {
      ...((detail.data.settings as Dto | undefined) ?? {}),
      ...(((settings.data as Dto | undefined)?.settings as Dto | undefined) ?? {}),
    };
    const institution = toInstitution(detail.data, orgId);
    const curriculum = cohortIds.flatMap((cohortId, i) =>
      (curriculumData[i] ?? []).map((item) => toCurriculumAssignment(item, cohortId)));
    const announcements = cohortIds.flatMap((cohortId, i) => {
      const cohortName = cohortViews.find((c) => c.id === cohortId)?.name ?? "Cohort";
      return (announcementData[i] ?? []).map((a) => ({ ...toInstAnnouncement(a), audience: str(a.audience, cohortName) }));
    });
    const kindMap: Record<string, "Deadline" | "Assessment" | "Review week" | "Holiday" | "Event"> = {
      DEADLINE: "Deadline", EXAM: "Assessment", HOLIDAY: "Holiday",
      CLASS: "Event", WORKSHOP: "Event", OTHER: "Event",
    };
    const events = (institutionEvents.data ?? []).map((e) => ({
      id: e.id, title: str(e.title, "Event"),
      date: str(e.startsAt) ? new Date(str(e.startsAt)).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : str(e.date, "—"),
      kind: kindMap[str(e.type)] ?? "Event",
      cohortId: str(e.cohortId) || undefined,
    }));
    const pendingInvites = (invitations.data ?? []).filter((i) => /pending|invit/i.test(str(i.status, "pending"))).length;
    const attention = toAttention(overview.data ?? null);
    const derivedAttention = [
      ...(pendingInvites ? [{ id: "att-invites", title: "Pending invitations", detail: `${pendingInvites} invitation(s) awaiting acceptance`, action: "Manage Invitations", view: "members" as const }] : []),
      ...(curriculum.some((c) => c.status !== "Published") ? [{ id: "att-curriculum", title: "Curriculum awaiting publication", detail: `${curriculum.filter((c) => c.status !== "Published").length} assignment(s)`, action: "View Curriculum", view: "curriculum" as const }] : []),
      ...(cohortViews.some((c) => c.status === "Starting soon") ? [{ id: "att-cohorts", title: "Cohorts starting soon", detail: `${cohortViews.filter((c) => c.status === "Starting soon").length} cohort(s)`, action: "View Cohorts", view: "cohorts" as const }] : []),
    ];
    const activityFeed = toActivityFeed(overview.data ?? null);
    const rolesDto = (roles.data ?? {}) as Dto;
    const matrix = rolesDto.matrix && typeof rolesDto.matrix === "object"
      ? (rolesDto.matrix as PermissionMatrix) : undefined;

    store.hydrate({
      mode: "live", loading: false, error: null, orgId,
      myApiRole, currentRole: toUiRole(myApiRole),
      institution,
      kpis: toKpis(overview.data ?? analytics.data ?? null, {
        students: studentDtos.length,
        instructors: instructorDtos.length,
        cohorts: cohortViews.filter((c) => c.status === "Active").length,
        cohortsStarting: cohortViews.filter((c) => c.status === "Starting soon").length,
        completion: cohortViews.length
          ? Math.round(cohortViews.reduce((a, c) => a + c.completion, 0) / cohortViews.length) : 0,
      }),
      activity: toActivitySeries(analytics.data ?? overview.data ?? null),
      activityByRange: {},
      outcomes: toOutcomes(analytics.data ?? overview.data ?? null),
      skills: toSkills(analytics.data ?? null),
      attention: attention.length ? attention : derivedAttention,
      activityFeed: activityFeed.length ? activityFeed
        : (audit.data ?? []).slice(0, 6).map((a) => ({
          id: a.id,
          text: [str(a.actorName), str(a.action)].filter(Boolean).join(" ") || "Institution activity",
          time: timeAgo(str(a.createdAt) || undefined),
        })),
      students: studentDtos.map(memberToStudent),
      instructors: instructorDtos.map(memberToInstructor),
      departments: (departments.data ?? []).map((d) => ({
        ...toDepartment(d),
        head: memberDtos.find((m) => str(m.userId) === str(d.headUserId))?.name
          ?? toDepartment(d).head,
      })),
      cohorts: cohortViews,
      curriculum,
      // No B14 contract for these surfaces: honest empty in live mode
      // (views render a gated notice), never sample rows.
      projects: [], assessments: [], reviews: [], research: [],
      placements: [], reports: store.reports,
      announcements, events,
      members: memberDtos.map(toMember),
      programs: programs.data ?? [], terms: terms.data ?? [],
      resources: resources.data ?? [], audit: audit.data ?? [],
      invitations: invitations.data ?? [],
      verification: (() => {
        const v = verification.data as Dto | undefined;
        if (v) return { ...v, status: str(v.verificationStatus) || str(v.status) };
        return detail.data.verificationStatus ? { status: detail.data.verificationStatus } : null;
      })(),
      researchGated: false,
      ...(matrix ? { matrix } : {}),
      settings: {
        name: str(settingsDto.name, institution.name),
        city: str(settingsDto.city, institution.city),
        academicYear: str(settingsDto.academicYear, institution.academicYear),
        semester: str(settingsDto.semester),
        invitePolicy: str(settingsDto.invitePolicy),
        dataRetention: str(settingsDto.dataRetention),
        studentVisibility: str(settingsDto.studentVisibility),
        brandColor: str(settingsDto.brandColor),
      },
    });
    void research.data;
  }, [
    meLoading, signedIn, orgId, user?.id, detail.data, detailError,
    overview.data, analytics.data, members.data, departments.data,
    cohorts.data, programs.data, terms.data, invitations.data,
    resources.data, settings.data, audit.data, roles.data,
    verification.data, curriculumKey, announcementKey, eventKey,
  ]);

  return { detail, overview, signedIn, meLoading };
}

// ---------------------------------------------------------------- P38
export function useCohortSync(orgId: string, cohortId: string) {
  const qc = useInvalidatorRegistration();
  const { signedIn, meLoading, user } = useEducationMe();
  const enabled = signedIn && Boolean(cohortId);
  const part = <T,>(name: string, fn: () => Promise<T>) =>
    useQuery({ queryKey: institutionKeys.cohortPart(cohortId, name), queryFn: fn, enabled, retry: noRetryOnAuth, staleTime: 15_000 });

  const detail = useQuery({
    queryKey: institutionKeys.cohortPart(cohortId, "detail"),
    queryFn: () => institutionsApi.cohortDetail(orgId, cohortId),
    enabled: enabled && Boolean(orgId), retry: noRetryOnAuth, staleTime: 15_000,
  });
  const institution = useQuery({
    queryKey: institutionKeys.part(orgId, "detail"),
    queryFn: () => institutionsApi.institution(orgId),
    enabled: enabled && Boolean(orgId), retry: noRetryOnAuth, staleTime: 30_000,
  });
  const members = part("members", () => institutionsApi.cohortMembers(cohortId));
  const curriculum = part("curriculum", () => institutionsApi.curriculum(cohortId));
  const assignments = part("assignments", () => institutionsApi.assignments(cohortId));
  const gradebook = part("gradebook", () => institutionsApi.gradebook(cohortId));
  const attendanceSessions = part("attendance-sessions", () => institutionsApi.attendanceSessions(cohortId));
  const attendance = part("attendance", () => institutionsApi.attendance(cohortId));
  const events = part("events", () => institutionsApi.calendar(cohortId));
  const announcements = part("announcements", () => institutionsApi.announcements(cohortId));
  const discussions = part("discussions", () => institutionsApi.discussions(cohortId));
  const resources = part("resources", () => institutionsApi.cohortResources(cohortId));
  const analytics = part("analytics", () => institutionsApi.cohortAnalytics(cohortId));
  const progress = part("progress", () => institutionsApi.cohortProgress(cohortId));
  const completion = part("completion", () => institutionsApi.completionEligibility(cohortId));
  const myProgress = useQuery({
    queryKey: ["institution", "my-academic-progress"],
    queryFn: institutionsApi.myAcademicProgress,
    enabled: signedIn, retry: noRetryOnAuth, staleTime: 30_000,
  });

  const assignmentIds = useMemo(
    () => (assignments.data ?? []).slice(0, 30).map((a) => a.id),
    [assignments.data],
  );
  const submissionQueries = useQueries({
    queries: assignmentIds.map((assignmentId) => ({
      queryKey: institutionKeys.cohortPart(cohortId, `submissions:${assignmentId}`),
      queryFn: () => institutionsApi.submissions(assignmentId),
      enabled, retry: noRetryOnAuth, staleTime: 15_000,
    })),
  });
  const submissionData = submissionQueries.map((q) => q.data);
  const submissionKey = JSON.stringify(submissionData);

  useEffect(() => {
    purgeOtherTenants(qc, orgId, cohortId);
    const store = useCohortStore.getState();
    if (store.cohortId !== cohortId || store.orgId !== orgId) {
      store.resetTenant(orgId, cohortId);
    }
  }, [qc, orgId, cohortId]);

  const detailError = detail.error instanceof ApiError ? detail.error : null;

  useEffect(() => {
    const store = useCohortStore.getState();
    if (meLoading) { store.hydrate({ mode: "loading", viewState: "loading" }); return; }
    if (!signedIn) {
      store.hydrate({
        ...emptyCohortTenant(), mode: "demo", viewState: "ready", orgId, cohortId,
        info: demoCohort.info, phases: demoCohort.phases,
        teachingTeam: demoCohort.teachingTeam, students: demoCohort.students,
        assignments: demoCohort.assignments, submissions: demoCohort.submissions,
        teams: demoCohort.teams, projects: demoCohort.projects,
        assessments: demoCohort.assessments, reviews: demoCohort.reviews,
        research: demoCohort.research, events: demoCohort.events,
        announcements: demoCohort.announcements,
        supportPlans: demoCohort.supportPlans, discussions: demoCohort.discussions,
        activity: demoCohort.activity, distribution: demoCohort.distribution,
        techCoverage: demoCohort.techCoverage,
      });
      return;
    }
    if (detailError?.status === 403 || detailError?.status === 404) {
      qc.removeQueries({ queryKey: ["cohort", cohortId] });
      store.hydrate({ ...emptyCohortTenant(), orgId, cohortId, mode: "denied", viewState: "ready", error: null });
      return;
    }
    if (detailError?.status === 401) {
      qc.removeQueries({ queryKey: ["cohort", cohortId] });
      void qc.invalidateQueries({ queryKey: ["me"] });
      store.hydrate({ ...emptyCohortTenant(), orgId, cohortId, mode: "error", viewState: "error", signInPrompt: true, error: "Your session expired. Sign in again to open this cohort." });
      return;
    }
    if (detailError) {
      store.hydrate({ mode: "error", viewState: "error", error: detailError.message });
      return;
    }
    if (!detail.data) { store.hydrate({ mode: "loading", viewState: "loading" }); return; }

    const memberDtos = members.data ?? [];
    const myMember = memberDtos.find((m) =>
      str(m.userId) === user?.id || str((m.user as Dto | undefined)?.id) === user?.id);
    const myApiRole = str(detail.data.myRole) || str(detail.data.role)
      || str(myMember?.role)
      || str(institution.data?.myRole) || str(institution.data?.role)
      || null;
    const isStudent = myApiRole === "STUDENT";
    const studentDtos = memberDtos.filter((m) => str(m.role, "STUDENT") === "STUDENT");
    const teachingDtos = memberDtos.filter((m) => TEACHING_API_ROLES.includes(str(m.role)));
    const assignmentViews = (assignments.data ?? []).map((a, i) => ({
      ...toAssignment(a),
      submitted: (submissionData[i] ?? []).length || toAssignment(a).submitted,
      total: num(a.total, studentDtos.length),
    }));
    const submissionViews = assignmentIds.flatMap((assignmentId, i) =>
      (submissionData[i] ?? []).map((s) => ({ ...toSubmission(s), assignmentId: str(s.assignmentId, assignmentId) })));
    const gradebookView = toGradebookView(gradebook.data ?? null, assignmentViews);
    const grades: Record<string, number> = {};
    let draftGrades = 0; let releasedGrades = 0;
    for (const row of gradebookView.rows) {
      for (const [assignmentId, cell] of Object.entries(row.cells)) {
        if (cell.score !== undefined) grades[`${row.studentId}:${assignmentId}`] = cell.score;
        if (cell.status === "draft") draftGrades += 1;
        if (cell.status === "released") releasedGrades += 1;
      }
    }
    const analyticsDto = analytics.data ?? null;
    const activitySeries = toActivitySeries(analyticsDto);
    const distribution = (analyticsDto?.distribution ?? []).map((r) => ({
      band: str(r.band) || str(r.label, "Band"), count: num(r.count),
    }));
    const progressDto = (progress.data ?? {}) as Dto;
    const info = toCohortInfo(detail.data, cohortId);

    store.hydrate({
      mode: "live", viewState: "ready", error: null, orgId, cohortId,
      myApiRole,
      roleView: isStudent ? "student" : "staff",
      archived: /archiv/i.test(str(detail.data.status)),
      info: { ...info, enrolled: info.enrolled || studentDtos.length },
      phases: toPhases(curriculum.data ?? []),
      teachingTeam: teachingDtos.map(toTeachingMember),
      students: studentDtos.map((dto) => {
        const view = toCohortStudent(dto);
        const progressRow = ((progress.data as Dto | undefined)?.students as Dto[] | undefined)
          ?.find((r) => str((r.student as Dto | undefined)?.id) === view.userId);
        const attendanceRow = ((attendance.data as Dto | undefined)?.students as Dto[] | undefined)
          ?.find((r) => str((r.student as Dto | undefined)?.id) === view.userId);
        const summary = attendanceRow?.summary as Dto | undefined;
        return {
          ...view,
          progress: progressRow ? num(progressRow.requiredPercent, view.progress) : view.progress,
          attendance: summary?.percent !== null && summary?.percent !== undefined
            ? num(summary.percent) : view.attendance,
        };
      }),
      assignments: assignmentViews,
      submissions: submissionViews,
      // No B14 contract for these surfaces: honest empty in live mode.
      teams: [], projects: [], assessments: [], reviews: [],
      research: [], supportPlans: [],
      events: (events.data ?? []).map(toCohortEvent),
      announcements: (announcements.data ?? []).map(toCohortAnnouncement),
      discussions: (discussions.data ?? []).map(toDiscussion),
      gradebook: gradebookView,
      grades,
      gradesPublished: releasedGrades > 0 && draftGrades === 0,
      attendanceSessions: attendanceSessions.data ?? [],
      attendanceSummary: (attendance.data as Dto | undefined) ?? null,
      completion: (completion.data as Dto | undefined) ?? null,
      resources: resources.data ?? [],
      myProgress: (() => {
        const items = ((myProgress.data as Dto | undefined)?.items as Dto[] | undefined) ?? [];
        const mine = items.find((i) => str((i.cohort as Dto | undefined)?.id) === cohortId);
        if (mine) return { ...mine, progress: mine.requiredPercent };
        const ownRow = ((progressDto.students as Dto[] | undefined) ?? [])
          .find((r) => str((r.student as Dto | undefined)?.id) === user?.id);
        return ownRow ? { ...ownRow, progress: ownRow.requiredPercent } : null;
      })(),
      activity: activitySeries.map((p) => ({ week: p.label, active: p.learners, done: p.contributors })),
      distribution,
      techCoverage: toSkills(analyticsDto).map((s) => ({
        tech: s.skill, coverage: s.coverage, evidence: s.evidence,
      })),
    });
    void isStaffApiRole;
  }, [
    meLoading, signedIn, orgId, cohortId, user?.id, detail.data, detailError,
    institution.data, members.data, curriculum.data, assignments.data,
    gradebook.data, attendanceSessions.data, attendance.data, events.data,
    announcements.data, discussions.data, resources.data, analytics.data,
    progress.data, completion.data, myProgress.data, submissionKey,
  ]);

  return { detail, signedIn, meLoading };
}
