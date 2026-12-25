"use client";
// P40 data layer. TanStack Query owns server state; results hydrate the
// Zustand store so existing components keep their design.
// Guests: labelled demo seed stays. Signed in: NO mock fallback — seed is
// cleared on entering live mode and API errors surface on the page.
import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { useMe } from "@/features/community/hooks/useCommunity";
import { practiceApi } from "../services/interview.api";
import type { ExecutionJobDto } from "../services/interview.api";
import {
  difficultyToApi, toBankQuestion, toSessionRecord, toTemplate,
} from "../services/interview.adapters";
import { useInterviewStore } from "../store/interview-ui.store";
import type { Difficulty } from "../types/interview.types";

export { useMe };
export const practiceKeys = {
  all: ["practice"] as const,
  types: ["practice", "types"] as const,
  templates: ["practice", "templates"] as const,
  questions: ["practice", "questions"] as const,
  problems: ["practice", "problems"] as const,
  languages: ["practice", "languages"] as const,
  executionStatus: ["practice", "execution-status"] as const,
  voiceStatus: ["practice", "voice-status"] as const,
  aiStatus: ["practice", "ai-status"] as const,
  sessions: ["practice", "sessions"] as const,
  submissions: ["practice", "submissions"] as const,
  analytics: ["practice", "analytics"] as const,
  recommendations: ["practice", "recommendations"] as const,
  invitations: ["practice", "invitations"] as const,
  job: (id: string) => ["practice", "execution-job", id] as const,
  questionSearch: (q: string, difficulty: string) =>
    ["practice", "questions", q, difficulty] as const,
};

function toast(msg: string) { useInterviewStore.getState().showToast(msg); }
function handleError(error: unknown) {
  toast(error instanceof Error ? error.message : "Something went wrong. Please retry.");
}

/**
 * Page-level hydration. Call once from InterviewPracticePage.
 * Returns auth + load state for the demo banner / loading / error states.
 */
export function usePracticeHydration() {
  const { signedIn, meLoading } = useMe();
  const qc = useQueryClient();
  const liveVersion = useInterviewStore((s) => s.liveVersion);
  const enabled = signedIn;

  const types = useQuery({
    queryKey: practiceKeys.types, enabled, retry: false, staleTime: 300_000,
    queryFn: () => practiceApi.types().then((r) => r.items),
  });
  const templates = useQuery({
    queryKey: practiceKeys.templates, enabled, retry: false, staleTime: 300_000,
    queryFn: () => practiceApi.templates().then((r) => r.items),
  });
  const questions = useQuery({
    queryKey: practiceKeys.questions, enabled, retry: false, staleTime: 300_000,
    queryFn: () => practiceApi.questions().then((r) => r.items),
  });
  const problems = useQuery({
    queryKey: practiceKeys.problems, enabled, retry: false, staleTime: 300_000,
    queryFn: () => practiceApi.problems().then((r) => r.items),
  });
  const languages = useQuery({
    queryKey: practiceKeys.languages, enabled, retry: false, staleTime: 300_000,
    queryFn: () => practiceApi.languages().then((r) => r.items),
  });
  const executionStatus = useQuery({
    queryKey: practiceKeys.executionStatus, enabled, retry: false, staleTime: 60_000,
    queryFn: () => practiceApi.executionStatus().then((r) => r.item),
  });
  const voiceStatus = useQuery({
    queryKey: practiceKeys.voiceStatus, enabled, retry: false, staleTime: 300_000,
    queryFn: () => practiceApi.voiceStatus().then((r) => r.item),
  });
  const aiStatus = useQuery({
    queryKey: practiceKeys.aiStatus, enabled, retry: false, staleTime: 300_000,
    queryFn: () => practiceApi.aiStatus().then((r) => r.item),
  });
  const sessions = useQuery({
    queryKey: practiceKeys.sessions, enabled, retry: false,
    queryFn: () => practiceApi.mySessions().then((r) => r.items),
  });
  const submissions = useQuery({
    queryKey: practiceKeys.submissions, enabled, retry: false,
    queryFn: () => practiceApi.mySubmissions().then((r) => r.items),
  });
  const analytics = useQuery({
    queryKey: practiceKeys.analytics, enabled, retry: false,
    queryFn: () => practiceApi.analytics().then((r) => r.item),
  });
  const recommendations = useQuery({
    queryKey: practiceKeys.recommendations, enabled, retry: false,
    queryFn: () => practiceApi.recommendations().then((r) => r.items),
  });
  const invitations = useQuery({
    queryKey: practiceKeys.invitations, enabled, retry: false,
    queryFn: () => practiceApi.myInvitations().then((r) => r.items),
  });

  // Flip to live + clear demo seed as soon as we know the user is signed in.
  useEffect(() => {
    if (signedIn) useInterviewStore.getState().enterLiveMode();
    else if (!meLoading) useInterviewStore.getState().exitLiveMode();
  }, [signedIn, meLoading]);

  // Store-driven mutations (create/pause/submit/invite...) bump liveVersion;
  // refetch the user-scoped lists so history/analytics stay real.
  const seenVersion = useRef(0);
  useEffect(() => {
    if (!signedIn || liveVersion === seenVersion.current) return;
    seenVersion.current = liveVersion;
    for (const key of [
      practiceKeys.sessions, practiceKeys.submissions, practiceKeys.analytics,
      practiceKeys.recommendations, practiceKeys.invitations,
    ]) void qc.invalidateQueries({ queryKey: key });
  }, [liveVersion, signedIn, qc]);

  const setLive = useInterviewStore.getState().setLive;
  useEffect(() => { if (types.data) setLive({ practiceTypes: types.data }); }, [types.data, setLive]);
  useEffect(() => {
    if (templates.data) setLive({ liveTemplates: templates.data.map(toTemplate) });
  }, [templates.data, setLive]);
  useEffect(() => {
    if (questions.data) setLive({ bankQuestions: questions.data.map(toBankQuestion) });
  }, [questions.data, setLive]);
  useEffect(() => { if (problems.data) setLive({ problems: problems.data }); }, [problems.data, setLive]);
  useEffect(() => { if (languages.data) setLive({ languages: languages.data }); }, [languages.data, setLive]);
  useEffect(() => {
    if (executionStatus.data) setLive({ executionStatus: executionStatus.data });
  }, [executionStatus.data, setLive]);
  useEffect(() => { if (voiceStatus.data) setLive({ voiceStatus: voiceStatus.data }); }, [voiceStatus.data, setLive]);
  useEffect(() => { if (aiStatus.data) setLive({ aiStatus: aiStatus.data }); }, [aiStatus.data, setLive]);
  useEffect(() => {
    if (sessions.data) {
      setLive({ summaries: sessions.data, history: sessions.data.map(toSessionRecord) });
    }
  }, [sessions.data, setLive]);
  useEffect(() => { if (submissions.data) setLive({ submissions: submissions.data }); }, [submissions.data, setLive]);
  useEffect(() => { if (analytics.data) setLive({ analytics: analytics.data }); }, [analytics.data, setLive]);
  useEffect(() => {
    if (recommendations.data) setLive({ recommendations: recommendations.data });
  }, [recommendations.data, setLive]);
  useEffect(() => { if (invitations.data) setLive({ invitations: invitations.data }); }, [invitations.data, setLive]);

  // Secondary failures surface as a toast; primary ones drive the page state.
  const secondaryError =
    types.error ?? templates.error ?? problems.error ?? languages.error ??
    executionStatus.error ?? voiceStatus.error ?? aiStatus.error ??
    submissions.error ?? recommendations.error ?? invitations.error;
  const toastedRef = useRef<unknown>(null);
  useEffect(() => {
    if (secondaryError && toastedRef.current !== secondaryError) {
      toastedRef.current = secondaryError;
      handleError(secondaryError);
    }
  }, [secondaryError]);

  const primary = [sessions, questions, analytics];
  const isLoading = signedIn && primary.some((q) => q.isLoading);
  const error = signedIn
    ? (sessions.error ?? questions.error ?? analytics.error)
    : null;
  return {
    signedIn, meLoading, isLoading, error,
    refetch: () => { void qc.invalidateQueries({ queryKey: practiceKeys.all }); },
  };
}

/** Server-side question-bank search (live only): q + difficulty go to the API. */
export function usePracticeQuestionSearch(query: string, difficulty: string, enabled: boolean) {
  return useQuery({
    queryKey: practiceKeys.questionSearch(query, difficulty),
    enabled, retry: false,
    queryFn: () => practiceApi.questions({
      q: query || undefined,
      difficulty: difficulty === "all"
        ? undefined
        : difficultyToApi(difficulty as Difficulty),
    }).then((r) => r.items.map(toBankQuestion)),
  });
}

const TERMINAL_JOB = ["COMPLETED", "FAILED", "ERROR", "DONE", "FINISHED", "CANCELLED"];
export const isTerminalJob = (job?: ExecutionJobDto | null) =>
  Boolean(job && TERMINAL_JOB.includes(job.status.toUpperCase()));

/** Poll an execution job until it reaches a terminal status. */
export function useExecutionJob(jobId: string | null) {
  return useQuery({
    queryKey: practiceKeys.job(jobId ?? "none"),
    enabled: Boolean(jobId), retry: false,
    queryFn: () => practiceApi.executionJob(jobId!).then((r) => r.item),
    refetchInterval: (query) => (isTerminalJob(query.state.data) ? false : 1500),
  });
}

export function usePracticeMutations() {
  const qc = useQueryClient();
  const invalidate = (...keys: readonly (readonly unknown[])[]) => {
    for (const k of keys) void qc.invalidateQueries({ queryKey: k });
  };

  const invite = useMutation({
    mutationFn: (body: { sessionId: string; inviteeEmail: string; role: string }) =>
      practiceApi.invite(body),
    onSuccess: () => {
      toast("Invitation sent.");
      invalidate(practiceKeys.invitations);
    },
    onError: handleError,
  });
  const respondInvitation = useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) =>
      accept ? practiceApi.acceptInvitation(id) : practiceApi.declineInvitation(id),
    onSuccess: (_d, vars) => {
      toast(vars.accept ? "Invitation accepted." : "Invitation declined.");
      invalidate(practiceKeys.invitations, practiceKeys.sessions);
    },
    onError: handleError,
  });
  const peerFeedback = useMutation({
    mutationFn: ({ sessionId, strengths, improvements, note }: {
      sessionId: string; strengths: string; improvements: string; note?: string;
    }) => practiceApi.peerFeedback(sessionId, {
      strengths: strengths ? [strengths] : [],
      improvements: improvements ? [improvements] : [],
      note,
    }),
    onSuccess: () => toast("Peer feedback submitted. Thank you!"),
    onError: handleError,
  });

  return { invite, respondInvitation, peerFeedback };
}

export const isExecutionUnavailable = (error: unknown) =>
  error instanceof ApiError &&
  (error.code === "EXECUTION_UNAVAILABLE" || error.status === 503);

export function useSessionTimer(active: boolean) {
  const tick = useInterviewStore((s) => s.tick);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [active, tick]);
}
export function useSavedQuestions() {
  const savedIds = useInterviewStore((s) => s.savedIds);
  const toggleSaved = useInterviewStore((s) => s.toggleSaved);
  return { savedIds, toggleSaved, isSaved: (id: string) => savedIds.includes(id) };
}
