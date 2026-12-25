"use client";
// B15 Career data layer (P39). TanStack Query owns server state; results
// hydrate the existing Zustand stores so P39 components keep their design.
// Guests: demo seed stays, clearly labelled by the page banner.
// Signed in: NO mock fallback — seed is cleared, API errors surface.
import { useEffect, useRef } from "react";
import {
  useMutation, useQuery, useQueryClient,
} from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { useMe } from "@/features/community/hooks/useCommunity";
import {
  careerApi, exportCoverLetterFile, exportResumeFile,
  type CareerGoal, type ResumeDto,
} from "../services/career.api";
import {
  dataToResumeContent, fmtDate, toActivity, toChecklist, toKpis,
  toModules, toPrepTask, toSkill, toStages, toUpcoming,
} from "../services/career.adapters";
import { usePrep } from "../store/preparation-ui.store";
import { useResumeStore } from "../store/resume-editor.store";
import type { PrepTask } from "../types/career.types";

export { useMe };
export const careerKeys = {
  all: ["career"] as const,
  overview: ["career", "overview"] as const,
  profile: ["career", "profile"] as const,
  goals: ["career", "goals"] as const,
  roles: ["career", "roles"] as const,
  tasks: ["career", "tasks"] as const,
  skillGaps: (id: string) => ["career", "skill-gaps", id] as const,
  roadmap: (id: string) => ["career", "roadmap", id] as const,
  resumes: ["career", "resumes"] as const,
  templates: ["career", "templates"] as const,
  versions: (id: string) => ["career", "resume-versions", id] as const,
  coverLetters: ["career", "cover-letters"] as const,
  jobRecommendations: ["career", "job-recommendations"] as const,
  analytics: ["career", "analytics"] as const,
  aiStatus: ["career", "ai-status"] as const,
};

function toast(msg: string) { usePrep.setState({ toast: msg }); }
function handleError(error: unknown) {
  toast(error instanceof Error ? error.message : "Something went wrong. Please retry.");
}
function useInvalidate() {
  const qc = useQueryClient();
  return (...keys: readonly (readonly unknown[])[]) => {
    for (const k of keys) void qc.invalidateQueries({ queryKey: k });
  };
}
const templateName = (slug: string) =>
  usePrep.getState().templates.find((t) => t.slug === slug)?.name ?? slug;

/**
 * Page-level hydration. Call once from CareerPreparationPage.
 * Returns auth + load state so the page can render demo banner (guest),
 * loading / error / empty states (signed in).
 */
export function useCareerHydration() {
  const { signedIn, meLoading } = useMe();
  const enabled = signedIn;

  const overview = useQuery({
    queryKey: careerKeys.overview, enabled, retry: false,
    queryFn: () => careerApi.overview().then((r) => r.item),
  });
  const profile = useQuery({
    queryKey: careerKeys.profile, enabled, retry: false,
    queryFn: () => careerApi.profile().then((r) => r.item),
  });
  const goals = useQuery({
    queryKey: careerKeys.goals, enabled, retry: false,
    queryFn: () => careerApi.goals().then((r) => r.items),
  });
  const roles = useQuery({
    queryKey: careerKeys.roles, enabled, retry: false, staleTime: 300_000,
    queryFn: () => careerApi.roles().then((r) => r.items),
  });
  const tasks = useQuery({
    queryKey: careerKeys.tasks, enabled, retry: false,
    queryFn: () => careerApi.tasks().then((r) => r.items),
  });
  const resumes = useQuery({
    queryKey: careerKeys.resumes, enabled, retry: false,
    queryFn: () => careerApi.resumes().then((r) => r.items),
  });
  const templates = useQuery({
    queryKey: careerKeys.templates, enabled, retry: false, staleTime: 300_000,
    queryFn: () => careerApi.templates().then((r) => r.items),
  });
  const analytics = useQuery({
    queryKey: careerKeys.analytics, enabled, retry: false,
    queryFn: () => careerApi.analytics().then((r) => r.item),
  });
  const jobRecommendations = useQuery({
    queryKey: careerKeys.jobRecommendations, enabled, retry: false,
    queryFn: () => careerApi.jobRecommendations().then((r) => r.items),
  });
  const aiStatus = useQuery({
    queryKey: careerKeys.aiStatus, enabled, retry: false, staleTime: 300_000,
    queryFn: () => careerApi.aiStatus().then((r) => r.item),
  });

  const activeGoalId =
    overview.data?.activeGoal?.id ??
    goals.data?.find((g) => g.isPrimary)?.id ??
    goals.data?.find((g) => g.status === "ACTIVE")?.id ??
    null;
  const skillGaps = useQuery({
    queryKey: careerKeys.skillGaps(activeGoalId ?? "none"),
    enabled: enabled && Boolean(activeGoalId), retry: false,
    queryFn: () => careerApi.skillGaps(activeGoalId!).then((r) => r.item),
  });
  const roadmap = useQuery({
    queryKey: careerKeys.roadmap(activeGoalId ?? "none"),
    enabled: enabled && Boolean(activeGoalId), retry: false,
    queryFn: () => careerApi.roadmap(activeGoalId!).then((r) => r.item),
  });

  // Flip to live + clear demo seed as soon as we know the user is signed in.
  useEffect(() => {
    if (signedIn) {
      usePrep.getState().enterLiveMode();
      if (useResumeStore.getState().saveState === "demo") {
        useResumeStore.getState().clearLive();
      }
    } else if (!meLoading && usePrep.getState().mode === "live") {
      usePrep.getState().exitLiveMode();
      useResumeStore.getState().resetDemo();
    }
  }, [signedIn, meLoading]);

  // Secondary failures surface as a toast (page-level error covers the
  // primary overview/tasks/goals/resumes queries).
  const secondaryError =
    roles.error ?? templates.error ?? analytics.error ?? profile.error;
  const toastedRef = useRef<unknown>(null);
  useEffect(() => {
    if (secondaryError && toastedRef.current !== secondaryError) {
      toastedRef.current = secondaryError;
      handleError(secondaryError);
    }
  }, [secondaryError]);

  // Overview / goal / readiness -> store
  useEffect(() => {
    const o = overview.data;
    if (!o) return;
    const role = roles.data?.find((r) => r.title === o.activeGoal?.roleTitle);
    usePrep.setState({
      overview: o,
      role: o.activeGoal?.roleTitle ?? "",
      planDays: o.activeGoal?.planDays ?? 0,
      activeGoalId: o.activeGoal?.id ?? usePrep.getState().activeGoalId,
      readinessScore: o.readiness?.score ?? null,
      readinessNote: o.readiness
        ? `Data coverage ${Math.round(o.readiness.dataCoverage)}% · methodology ${o.readiness.methodologyVersion}`
        : "Set a career goal to compute your preparation readiness.",
      goalSummary: role?.description ?? "",
      goalStack: role?.tools ?? [],
      goalMeta: o.activeGoal
        ? `${o.activeGoal.status} · target ${fmtDate(o.activeGoal.targetDate)}`
        : "",
      tasksDone: o.counts.tasksDone, tasksTotal: o.counts.tasksTotal,
      dayOfPlan: null,
      kpis: toKpis(o), checklist: toChecklist(o),
      checklistDone: o.milestones.filter((m) => m.completedAt).map((m) => m.title),
      upcoming: toUpcoming(o), modules: toModules(o),
    });
  }, [overview.data, roles.data]);

  useEffect(() => {
    if (profile.data) usePrep.setState({ profile: profile.data });
  }, [profile.data]);
  useEffect(() => {
    if (goals.data) {
      usePrep.setState({
        goals: goals.data,
        activeGoalId: usePrep.getState().activeGoalId ??
          goals.data.find((g) => g.isPrimary)?.id ?? null,
      });
    }
  }, [goals.data]);
  useEffect(() => {
    if (roles.data) {
      usePrep.setState({
        roles: roles.data,
        roleOptions: roles.data.map((r) => ({
          id: r.id, title: r.title, description: r.description,
        })),
      });
    }
  }, [roles.data]);
  useEffect(() => {
    if (tasks.data) usePrep.setState({ tasks: tasks.data.map(toPrepTask) });
  }, [tasks.data]);
  useEffect(() => {
    if (skillGaps.data) {
      usePrep.setState({ skills: skillGaps.data.items.map(toSkill) });
    } else if (enabled && !activeGoalId) {
      usePrep.setState({ skills: [] });
    }
  }, [skillGaps.data, enabled, activeGoalId]);
  useEffect(() => {
    if (roadmap.data) usePrep.setState({ stages: toStages(roadmap.data) });
  }, [roadmap.data]);
  useEffect(() => {
    if (templates.data) usePrep.setState({ templates: templates.data });
  }, [templates.data]);
  useEffect(() => {
    if (analytics.data) {
      usePrep.setState({
        analytics: analytics.data, activity: toActivity(analytics.data),
      });
    }
  }, [analytics.data]);
  useEffect(() => {
    if (jobRecommendations.data) {
      usePrep.setState({ jobRecommendations: jobRecommendations.data });
    }
  }, [jobRecommendations.data]);
  useEffect(() => {
    if (aiStatus.data) usePrep.setState({ aiStatus: aiStatus.data });
  }, [aiStatus.data]);

  // Resume: hydrate the most recently updated one (list order = server's).
  const hydratedResumeId = useRef<string | null>(null);
  useEffect(() => {
    const list = resumes.data;
    if (!list) return;
    if (list.length === 0) {
      if (useResumeStore.getState().resumeId) useResumeStore.getState().clearLive();
      hydratedResumeId.current = null;
      return;
    }
    const dto = list[0];
    const store = useResumeStore.getState();
    // Don't clobber unsaved local edits on refetch.
    if (store.dirty && store.resumeId === dto.id) return;
    if (hydratedResumeId.current === dto.id && store.revision === dto.revision) return;
    hydratedResumeId.current = dto.id;
    store.hydrateFromDto(dto, templateName(dto.templateSlug));
  }, [resumes.data, templates.data]);

  useResumeAutosave(signedIn);

  const queries = [
    overview, profile, goals, roles, tasks, resumes, templates, analytics,
  ];
  const isLoading = signedIn && queries.some((q) => q.isLoading);
  const error = signedIn
    ? (overview.error ?? tasks.error ?? goals.error ?? resumes.error)
    : null;
  const isEmpty = Boolean(
    signedIn && overview.data && !overview.data.activeGoal,
  );
  return {
    signedIn, meLoading, isLoading, error, isEmpty,
    refetch: () => { for (const q of queries) void q.refetch(); },
  };
}

/** Debounced write-through autosave for resume edits (optimistic
 *  concurrency via revision; 409 reloads the server copy, no mock). */
function useResumeAutosave(signedIn: boolean) {
  const qc = useQueryClient();
  const dirty = useResumeStore((s) => s.dirty);
  const resumeId = useResumeStore((s) => s.resumeId);
  useEffect(() => {
    if (!signedIn || !dirty || !resumeId) return;
    const timer = setTimeout(() => { void saveResumeNow(qc); }, 1200);
    return () => clearTimeout(timer);
  }, [signedIn, dirty, resumeId, qc]);
}

async function saveResumeNow(
  qc: ReturnType<typeof useQueryClient>,
): Promise<boolean> {
  const s = useResumeStore.getState();
  if (!s.resumeId || !s.dirty) return true;
  s.setSaveState("saving");
  try {
    const { item } = await careerApi.patchResume(s.resumeId, {
      content: dataToResumeContent(s.resume, s.rawContent),
      revision: s.revision,
    });
    useResumeStore.getState().hydrateFromDto(item, templateName(item.templateSlug));
    void qc.invalidateQueries({ queryKey: careerKeys.overview });
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      toast("Resume changed elsewhere — reloaded the latest saved version.");
      try {
        const { item } = await careerApi.resume(s.resumeId);
        useResumeStore.getState().hydrateFromDto(item, templateName(item.templateSlug));
      } catch { useResumeStore.getState().setSaveState("error"); }
      return false;
    }
    useResumeStore.getState().setSaveState("error");
    handleError(error);
    return false;
  }
}

// ---------- mutations (write-through when live, local when demo) ----------
export function useCareerMutations() {
  const { signedIn } = useMe();
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  const mode = usePrep((s) => s.mode);
  const live = signedIn && mode === "live";

  const toggleTaskMut = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      careerApi.patchTask(id, { status: done ? "completed" : "todo" }),
    onSuccess: () => invalidate(careerKeys.tasks, careerKeys.overview, careerKeys.analytics),
    onError: (e, vars) => { usePrep.getState().toggleTask(vars.id); handleError(e); },
  });
  const addTaskMut = useMutation({
    mutationFn: (t: PrepTask) =>
      careerApi.createTask({
        title: t.title, area: t.area, priority: "medium",
        dueAt: new Date().toISOString(),
      }),
    onSuccess: () => {
      toast("Task added to your plan.");
      invalidate(careerKeys.tasks, careerKeys.overview);
    },
    onError: handleError,
  });

  const createGoalMut = useMutation({
    mutationFn: async (input: {
      roleId: string; planDays: number; weeklyHours: number;
    }) => {
      const target = new Date(Date.now() + input.planDays * 86_400_000);
      const { item } = await careerApi.createGoal({
        roleId: input.roleId, targetDate: target.toISOString(),
        weeklyHours: input.weeklyHours, isPrimary: true,
      });
      await careerApi.activateGoal(item.id).catch(() => undefined);
      return item;
    },
    onSuccess: (goal: CareerGoal) => {
      toast(`Career goal set to ${goal.roleTitle}.`);
      invalidate(careerKeys.goals, careerKeys.overview,
        careerKeys.skillGaps(goal.id), careerKeys.roadmap(goal.id));
    },
    onError: handleError,
  });
  const activateGoalMut = useMutation({
    mutationFn: (id: string) => careerApi.activateGoal(id),
    onSuccess: () => invalidate(careerKeys.goals, careerKeys.overview),
    onError: handleError,
  });
  const profileMut = useMutation({
    mutationFn: (weeklyHours: number) => careerApi.patchProfile({ weeklyHours }),
    onSuccess: () => invalidate(careerKeys.profile, careerKeys.overview),
    onError: handleError,
  });
  const generateRoadmapMut = useMutation({
    mutationFn: (goalId: string) => careerApi.generateRoadmap(goalId),
    onSuccess: (_d, goalId) => {
      toast("Roadmap generated from your skill gaps.");
      invalidate(careerKeys.roadmap(goalId), careerKeys.overview);
    },
    onError: handleError,
  });

  const createResumeMut = useMutation({
    mutationFn: () => {
      const prep = usePrep.getState();
      const templateSlug = prep.templates[0]?.slug;
      const roleId = prep.goals.find((g) => g.id === prep.activeGoalId)?.roleId;
      return careerApi.createResume({
        title: prep.role ? `${prep.role} Resume` : "My Resume",
        kind: "general",
        ...(templateSlug ? { templateSlug } : {}),
        ...(roleId ? { targetRoleId: roleId } : {}),
      });
    },
    onSuccess: ({ item }: { item: ResumeDto }) => {
      useResumeStore.getState().hydrateFromDto(item, templateName(item.templateSlug));
      toast("Resume created.");
      invalidate(careerKeys.resumes, careerKeys.overview);
    },
    onError: handleError,
  });
  const templateMut = useMutation({
    mutationFn: async (slug: string) => {
      await saveResumeNow(qc);
      const s = useResumeStore.getState();
      if (!s.resumeId) throw new Error("Create a resume first.");
      return careerApi.patchResume(s.resumeId, {
        templateSlug: slug, revision: s.revision,
      });
    },
    onSuccess: ({ item }) => {
      useResumeStore.getState().hydrateFromDto(item, templateName(item.templateSlug));
      toast(`Template set to ${templateName(item.templateSlug)}.`);
      invalidate(careerKeys.resumes);
    },
    onError: handleError,
  });
  const analyzeMut = useMutation({
    mutationFn: async () => {
      await saveResumeNow(qc);
      const s = useResumeStore.getState();
      if (!s.resumeId) throw new Error("Create a resume first.");
      return careerApi.analyzeResume(s.resumeId, {
        ...(s.resume.targetJob ? { jobDescription: s.resume.targetJob } : {}),
      });
    },
    onSuccess: ({ item }) => useResumeStore.setState({ analysis: item }),
    onError: handleError,
  });
  const tailorMut = useMutation({
    mutationFn: async () => {
      await saveResumeNow(qc);
      const s = useResumeStore.getState();
      if (!s.resumeId) throw new Error("Create a resume first.");
      return careerApi.tailorResume(s.resumeId, {
        ...(s.resume.targetJob ? { jobDescription: s.resume.targetJob } : {}),
      });
    },
    onSuccess: ({ item }) => {
      useResumeStore.getState().hydrateFromDto(item, templateName(item.templateSlug));
      toast("Resume tailored for the target job.");
      invalidate(careerKeys.resumes, careerKeys.overview);
    },
    onError: handleError,
  });

  return {
    live,
    toggleTask: (id: string) => {
      const task = usePrep.getState().tasks.find((t) => t.id === id);
      usePrep.getState().toggleTask(id); // optimistic
      if (live && task) toggleTaskMut.mutate({ id, done: !task.done });
    },
    addTask: (t: PrepTask) => {
      if (live) addTaskMut.mutate(t);
      else usePrep.getState().addTask(t);
    },
    /** Role select: activate an existing goal for the role, else create. */
    selectRole: (roleId: string, planDays: number, weeklyHours: number) => {
      if (!live) {
        const title = usePrep.getState().roleOptions.find((r) => r.id === roleId)?.title ?? roleId;
        usePrep.setState({ role: title, planDays, overlay: null, toast: `Target role set to ${title} (demo).` });
        return;
      }
      const existing = usePrep.getState().goals.find((g) => g.roleId === roleId);
      usePrep.setState({ overlay: null });
      if (existing) activateGoalMut.mutate(existing.id);
      else createGoalMut.mutate({ roleId, planDays, weeklyHours });
    },
    saveGoalPreferences: (roleId: string, planDays: number, dailyHours: number) => {
      if (!live) {
        const title = usePrep.getState().roleOptions.find((r) => r.id === roleId)?.title ?? roleId;
        usePrep.setState({
          role: title, planDays, overlay: null,
          toast: "Career goal updated (demo, local only).",
        });
        return;
      }
      profileMut.mutate(Math.round(dailyHours * 7));
      const prep = usePrep.getState();
      const active = prep.goals.find((g) => g.id === prep.activeGoalId);
      usePrep.setState({ overlay: null });
      if (active && active.roleId === roleId) {
        void careerApi.patchGoal(active.id, {
          weeklyHours: Math.round(dailyHours * 7),
          targetDate: new Date(Date.now() + planDays * 86_400_000).toISOString(),
        }).then(() => {
          toast("Career goal updated.");
          invalidate(careerKeys.goals, careerKeys.overview);
        }).catch(handleError);
      } else {
        const existing = prep.goals.find((g) => g.roleId === roleId);
        if (existing) activateGoalMut.mutate(existing.id);
        else createGoalMut.mutate({
          roleId, planDays, weeklyHours: Math.round(dailyHours * 7),
        });
      }
    },
    generateRoadmap: () => {
      const goalId = usePrep.getState().activeGoalId;
      if (live && goalId) generateRoadmapMut.mutate(goalId);
    },
    generatingRoadmap: generateRoadmapMut.isPending,
    createResume: () => createResumeMut.mutate(),
    creatingResume: createResumeMut.isPending,
    setTemplate: (slug: string, name: string) => {
      if (live) templateMut.mutate(slug);
      else {
        useResumeStore.getState().update({ template: name });
        usePrep.setState({ overlay: null, toast: `Template set to ${name} (demo).` });
      }
    },
    analyzeResume: () => analyzeMut.mutate(),
    analyzing: analyzeMut.isPending,
    tailorResume: () => tailorMut.mutate(),
    tailoring: tailorMut.isPending,
    exportResume: async (format: "pdf" | "text" | "json") => {
      const s = useResumeStore.getState();
      if (!s.resumeId) { toast("Create a resume first."); return; }
      await saveResumeNow(qc);
      await exportResumeFile(s.resumeId, format);
      toast(`Resume exported as ${format.toUpperCase()}.`);
    },
  };
}

export function useResumeVersions(enabled: boolean) {
  const qc = useQueryClient();
  const resumeId = useResumeStore((s) => s.resumeId);
  const invalidate = useInvalidate();
  const versions = useQuery({
    queryKey: careerKeys.versions(resumeId ?? "none"),
    enabled: enabled && Boolean(resumeId), retry: false,
    queryFn: () => careerApi.resumeVersions(resumeId!).then((r) => r.items),
  });
  const save = useMutation({
    mutationFn: async () => {
      await saveResumeNow(qc);
      const s = useResumeStore.getState();
      if (!s.resumeId) throw new Error("Create a resume first.");
      return careerApi.saveResumeVersion(s.resumeId);
    },
    onSuccess: () => {
      toast("Version saved.");
      if (resumeId) invalidate(careerKeys.versions(resumeId));
    },
    onError: handleError,
  });
  const restore = useMutation({
    mutationFn: (versionId: string) => {
      const s = useResumeStore.getState();
      if (!s.resumeId) throw new Error("Create a resume first.");
      return careerApi.restoreResumeVersion(s.resumeId, versionId);
    },
    onSuccess: ({ item }) => {
      useResumeStore.getState().hydrateFromDto(item, templateName(item.templateSlug));
      toast("Version restored.");
      invalidate(careerKeys.resumes, careerKeys.overview);
    },
    onError: handleError,
  });
  return { versions, save, restore };
}

/** Cover letters: API wired; P39 has no cover-letter UI yet. */
export function useCoverLetters() {
  const { signedIn } = useMe();
  const invalidate = useInvalidate();
  const list = useQuery({
    queryKey: careerKeys.coverLetters, enabled: signedIn, retry: false,
    queryFn: () => careerApi.coverLetters().then((r) => r.items),
  });
  const create = useMutation({
    mutationFn: (body: Record<string, unknown>) => careerApi.createCoverLetter(body),
    onSuccess: () => invalidate(careerKeys.coverLetters, careerKeys.overview),
    onError: handleError,
  });
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      careerApi.patchCoverLetter(id, body),
    onSuccess: () => invalidate(careerKeys.coverLetters),
    onError: handleError,
  });
  const remove = useMutation({
    mutationFn: (id: string) => careerApi.deleteCoverLetter(id),
    onSuccess: () => invalidate(careerKeys.coverLetters, careerKeys.overview),
    onError: handleError,
  });
  return {
    list, create, update, remove,
    exportFile: (id: string, format = "pdf") => exportCoverLetterFile(id, format),
  };
}
