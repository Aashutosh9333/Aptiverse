"use client";
// P40 UI store. Guests: labelled sample seed below drives the demo.
// Signed in (mode "live"): seed is cleared, TanStack Query hydration
// (hooks/useInterview.ts) fills the live fields from /api/v1/practice/*, and
// session actions write through to the API — errors surface as toasts,
// never as silent mock fallback.
import { create } from "zustand";
import { ApiError } from "@/lib/api";
import { checklistSeed, questionBank, recentSessions, seededFeedback, upcomingSeed } from "../data/interview.mock";
import { buildFeedback, questionsForConfig, typeTitle } from "../utils/interview.utils";
import { practiceApi } from "../services/interview.api";
import type {
  ExecutionStatusDto, PracticeAnalyticsDto, PracticeInvitationDto,
  PracticeLanguageDto, PracticeProblemDto, PracticeRecommendationDto,
  PracticeSessionDto, PracticeSessionSummaryDto, PracticeSubmissionDto,
  PracticeTypeDto, ServiceStatusDto,
} from "../services/interview.api";
import {
  categoryForType, deliveryModeFor, difficultyToApi, isActiveStatus,
  isDoneStatus, isPausedStatus, isResumableStatus, selectedLabels,
  toActiveSession, toFeedbackReport, typeForCategory,
} from "../services/interview.adapters";
import type {
  ActiveSession, BankQuestion, FeedbackReport, InterviewConfig, InterviewTemplate,
  PracticeTab, ScheduledSession, SessionRecord, WorkspaceKind,
} from "../types/interview.types";

export const defaultConfig: InterviewConfig = {
  type: "full-mock", role: "Junior Full-Stack Developer", difficulty: "Intermediate",
  topics: ["JavaScript", "React", "Node.js", "PostgreSQL"], durationMin: 45,
  mode: "AI-assisted", feedbackMode: "After interview", context: "",
};

const emptyFeedback: FeedbackReport = {
  sessionId: "", title: "Interview feedback", durationMin: 0, questionCount: 0,
  criteria: [], strengths: [], improvements: [], nextSteps: [], questionFeedback: [],
  source: "No evaluation loaded yet.", overallScore: null, coverage: null,
  evaluationStatus: "PENDING",
};

export interface LiveData {
  practiceTypes: PracticeTypeDto[];
  liveTemplates: InterviewTemplate[];
  bankQuestions: BankQuestion[];
  problems: PracticeProblemDto[];
  languages: PracticeLanguageDto[];
  executionStatus: ExecutionStatusDto | null;
  voiceStatus: ServiceStatusDto | null;
  aiStatus: ServiceStatusDto | null;
  summaries: PracticeSessionSummaryDto[];
  submissions: PracticeSubmissionDto[];
  analytics: PracticeAnalyticsDto | null;
  recommendations: PracticeRecommendationDto[];
  invitations: PracticeInvitationDto[];
}
const emptyLive: LiveData = {
  practiceTypes: [], liveTemplates: [], bankQuestions: [], problems: [],
  languages: [], executionStatus: null, voiceStatus: null, aiStatus: null,
  summaries: [], submissions: [], analytics: null, recommendations: [], invitations: [],
};

interface State extends LiveData {
  mode: "demo" | "live";
  tab: PracticeTab; workspace: WorkspaceKind | null;
  wizardOpen: boolean; wizardType: InterviewConfig["type"] | null;
  scheduleOpen: boolean; inviteOpen: boolean; privacyOpen: boolean; exportOpen: boolean;
  pauseOpen: boolean; endOpen: boolean; calendarOpen: boolean;
  questionDetailId: string | null; sessionDetailId: string | null;
  toast: string; demoState: "none" | "loading" | "empty" | "error";
  savedIds: string[]; checklist: typeof checklistSeed;
  scheduled: ScheduledSession[]; history: SessionRecord[];
  session: ActiveSession | null; feedback: FeedbackReport;
  privacy: { recording: boolean; transcript: boolean; shareWithMentor: boolean; retentionDays: number };
  /** Label of an in-flight live action (create/pause/submit...), if any. */
  busy: string | null;
  saveState: "idle" | "saving" | "saved" | "error";
  savedAt: string | null;
  /** Bumped after live mutations so hydration queries refetch. */
  liveVersion: number;
  setTab: (t: PracticeTab) => void;
  openWizard: (type?: InterviewConfig["type"]) => void; closeWizard: () => void;
  setFlag: (k: "scheduleOpen" | "inviteOpen" | "privacyOpen" | "exportOpen" | "pauseOpen" | "endOpen" | "calendarOpen", v: boolean) => void;
  setQuestionDetail: (id: string | null) => void; setSessionDetail: (id: string | null) => void;
  showToast: (m: string) => void; setDemoState: (d: State["demoState"]) => void;
  toggleSaved: (id: string) => void; toggleChecklist: (id: string) => void;
  addScheduled: (s: ScheduledSession) => void; reschedule: (id: string, date: string, time: string) => void;
  startSession: (config: InterviewConfig) => void;
  resumePaused: () => void;
  resumeSessionById: (id: string) => void;
  setAnswer: (qid: string, text: string) => void;
  setSelectedOptions: (qid: string, options: string[]) => void;
  setMarked: (qid: string, marked: boolean) => void;
  setCodeAnswer: (qid: string, code: string, language: string) => void;
  setIndex: (i: number) => void;
  tick: () => void; setPaused: (p: boolean) => void; pauseAndExit: () => void;
  showFollowUp: (qid: string) => void;
  setRound: (r: number) => void;
  endSession: () => void; closeWorkspace: () => void; viewFeedback: (id: string) => void;
  setPrivacy: (p: State["privacy"]) => void;
  enterLiveMode: () => void; exitLiveMode: () => void;
  setLive: (patch: Partial<LiveData & { history: SessionRecord[] }>) => void;
  bumpLive: () => void;
}

let counter = 13;
let toastTimer: ReturnType<typeof setTimeout> | null = null;

// ---- debounced answer autosave (live only, revision-checked) ----
const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();
const dirtyQuestions = new Set<string>();
const savingQuestions = new Set<string>();
const savingPromises = new Map<string, Promise<void>>();
let saveQuestionImpl: (qid: string) => Promise<void> = async () => undefined;

function errMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please retry.";
}

export const useInterviewStore = create<State>()((set, get) => {
  const scheduleSave = (qid: string) => {
    if (get().mode !== "live" || !get().session?.live) return;
    dirtyQuestions.add(qid);
    set({ saveState: "saving" });
    const existing = saveTimers.get(qid);
    if (existing) clearTimeout(existing);
    saveTimers.set(qid, setTimeout(() => { void saveQuestion(qid); }, 800));
  };

  const saveQuestion = (qid: string): Promise<void> => {
    const promise = doSaveQuestion(qid);
    savingPromises.set(qid, promise);
    void promise.finally(() => {
      if (savingPromises.get(qid) === promise) savingPromises.delete(qid);
    });
    return promise;
  };
  const doSaveQuestion = async (qid: string): Promise<void> => {
    const session = get().session;
    if (!session?.live || savingQuestions.has(qid)) return;
    const timer = saveTimers.get(qid);
    if (timer) { clearTimeout(timer); saveTimers.delete(qid); }
    dirtyQuestions.delete(qid);
    savingQuestions.add(qid);
    const snapshot = {
      text: session.answers[qid] ?? "",
      selectedOptions: session.selectedOptions?.[qid] ?? [],
      code: session.codeAnswers?.[qid]?.code,
      language: session.codeAnswers?.[qid]?.language,
      marked: session.marked?.[qid] ?? false,
    };
    try {
      const revision = session.revisions?.[qid] ?? 0;
      const { item } = await practiceApi.saveAnswer(session.id, qid, {
        ...snapshot, ...(revision >= 1 ? { revision } : {}),
      });
      const current = get().session;
      if (current?.id === session.id) {
        set({
          saveState: dirtyQuestions.size ? "saving" : "saved",
          savedAt: item.savedAt,
          session: {
            ...current,
            revisions: { ...(current.revisions ?? {}), [qid]: item.revision },
          },
        });
        // Edited again while saving: persist the newer value too.
        if ((current.answers[qid] ?? "") !== snapshot.text ||
            (current.codeAnswers?.[qid]?.code ?? undefined) !== snapshot.code) {
          scheduleSave(qid);
        }
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // Someone/somewhere else saved first: reload the server copy for
        // this question instead of overwriting it.
        try {
          const { item: dto } = await practiceApi.session(session.id);
          const serverQ = dto.questions?.find((q) => q.id === qid);
          const current = get().session;
          if (current?.id === session.id && serverQ) {
            set({
              saveState: "saved",
              session: {
                ...current,
                answers: { ...current.answers, [qid]: serverQ.answer?.text ?? "" },
                selectedOptions: {
                  ...(current.selectedOptions ?? {}),
                  [qid]: selectedLabels(serverQ.answer?.selectedOptions),
                },
                marked: { ...(current.marked ?? {}), [qid]: Boolean(serverQ.answer?.marked) },
                revisions: {
                  ...(current.revisions ?? {}),
                  [qid]: serverQ.answer?.revision ?? 0,
                },
              },
            });
          }
          get().showToast("This answer changed elsewhere — reloaded the latest saved version.");
        } catch {
          set({ saveState: "error" });
          get().showToast("Save conflict — could not reload the latest answer. Please retry.");
        }
      } else {
        set({ saveState: "error" });
        get().showToast(`Answer could not be saved: ${errMessage(error)}`);
      }
    } finally {
      savingQuestions.delete(qid);
    }
  };

  saveQuestionImpl = saveQuestion;
  const hydrateSession = (dto: PracticeSessionDto, config: InterviewConfig) => {
    const flavour = ["voice", "peer", "project", "resume", "job-specific"].includes(config.type);
    const workspace = flavour ? config.type : typeForCategory(dto.category);
    const active = toActiveSession(dto, { ...config, type: workspace });
    set({
      session: active, workspace, wizardOpen: false, busy: null,
      saveState: "idle", savedAt: null, sessionDetailId: null,
    });
  };

  const openLiveSession = async (id: string) => {
    if (get().busy) return;
    set({ busy: "Opening session…" });
    try {
      let { item: dto } = await practiceApi.session(id);
      if (isDoneStatus(dto.status)) {
        set({
          feedback: toFeedbackReport(dto), workspace: "feedback", session: null,
          busy: null, sessionDetailId: null,
        });
        return;
      }
      if (isPausedStatus(dto.status)) {
        ({ item: dto } = await practiceApi.resumeSession(id));
      } else if (!isActiveStatus(dto.status)) {
        ({ item: dto } = await practiceApi.startSession(id));
      }
      const type = typeForCategory(dto.category);
      hydrateSession(dto, { ...defaultConfig, type, mode: "Self-paced" });
      get().bumpLive();
    } catch (error) {
      set({ busy: null });
      get().showToast(errMessage(error));
    }
  };

  return {
    ...emptyLive,
    mode: "demo",
    tab: "overview", workspace: null, wizardOpen: false, wizardType: null,
    scheduleOpen: false, inviteOpen: false, privacyOpen: false, exportOpen: false,
    pauseOpen: false, endOpen: false, calendarOpen: false,
    questionDetailId: null, sessionDetailId: null, toast: "", demoState: "none",
    savedIds: ["Q-JS-01", "Q-PG-01", "Q-SD-01"], checklist: checklistSeed,
    scheduled: upcomingSeed, history: recentSessions, session: null, feedback: seededFeedback,
    privacy: { recording: false, transcript: true, shareWithMentor: false, retentionDays: 30 },
    busy: null, saveState: "idle", savedAt: null, liveVersion: 0,

    setTab: (tab) => set({ tab, workspace: null }),
    openWizard: (type) => set({ wizardOpen: true, wizardType: type ?? null }),
    closeWizard: () => set({ wizardOpen: false }),
    setFlag: (k, v) => set({ [k]: v } as Partial<State>),
    setQuestionDetail: (questionDetailId) => set({ questionDetailId }),
    setSessionDetail: (sessionDetailId) => set({ sessionDetailId }),
    showToast: (toast) => {
      set({ toast });
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => set({ toast: "" }), 4200);
    },
    setDemoState: (demoState) => { if (get().mode === "demo") set({ demoState }); },
    toggleSaved: (id) => set((s) => ({ savedIds: s.savedIds.includes(id) ? s.savedIds.filter((x) => x !== id) : [...s.savedIds, id] })),
    toggleChecklist: (id) => set((s) => ({ checklist: s.checklist.map((c) => c.id === id ? { ...c, done: !c.done, status: !c.done ? "Completed" : "Pending" } : c) })),
    addScheduled: (s) => set((st) => ({ scheduled: [...st.scheduled, s] })),
    reschedule: (id, date, time) => set((st) => ({ scheduled: st.scheduled.map((s) => s.id === id ? { ...s, date, time } : s) })),

    startSession: (config) => {
      if (get().mode !== "live") {
        const questions = questionsForConfig(config);
        const rounds = config.type === "full-mock" ? ["Technical", "Coding", "Behavioral"] : [typeTitle[config.type]];
        set({
          wizardOpen: false, workspace: config.type,
          session: { id: `INT-2026-${String(counter++).padStart(3, "0")}`, config, title: `${typeTitle[config.type]} — ${config.role}`,
            questions, answers: {}, index: 0, elapsedSec: 0, paused: false, round: 0, rounds, followUpsShown: {} },
        });
        return;
      }
      if (get().busy) return;
      set({ busy: "Creating session…" });
      void (async () => {
        try {
          const category = config.category ?? categoryForType[config.type];
          const supported = get().practiceTypes.find((t) => t.category === category)?.deliveryModes;
          const deliveryMode = deliveryModeFor(config, supported);
          const { item: created } = await practiceApi.createSession(
            config.templateId
              ? { templateId: config.templateId, deliveryMode }
              : {
                  category, difficulty: difficultyToApi(config.difficulty),
                  durationMinutes: config.durationMin, deliveryMode,
                },
          );
          let dto = created;
          if (!isActiveStatus(dto.status) && !isDoneStatus(dto.status)) {
            try {
              ({ item: dto } = await practiceApi.startSession(dto.id));
            } catch (error) {
              if (error instanceof ApiError && error.status === 409) {
                ({ item: dto } = await practiceApi.session(dto.id));
              } else throw error;
            }
          }
          hydrateSession(dto, config);
          get().bumpLive();
          get().showToast("Interview session started.");
        } catch (error) {
          set({ busy: null });
          get().showToast(`Could not start session: ${errMessage(error)}`);
        }
      })();
    },

    resumePaused: () => {
      if (get().mode === "live") {
        const resumable = get().summaries.find((s) => isResumableStatus(s.status));
        if (!resumable) {
          get().showToast("No paused or in-progress session to resume.");
          return;
        }
        void openLiveSession(resumable.id);
        return;
      }
      const config: InterviewConfig = { ...defaultConfig, type: "technical", topics: ["Node.js", "Express.js"], durationMin: 30 };
      const questions = questionsForConfig(config).concat(questionBank.slice(0, 4)).slice(0, 10);
      const answers: Record<string, string> = {};
      questions.slice(0, 6).forEach((q) => { answers[q.id] = "Recorded earlier in this paused demo session."; });
      set({ workspace: "technical", session: { id: "INT-2026-PAUSED", config, title: "REST API Interview Practice",
        questions, answers, index: 6, elapsedSec: 1080, paused: false, round: 0, rounds: ["Technical"], followUpsShown: {} } });
      get().showToast("Session recovered — 6 of 10 answers restored (demo).");
    },
    resumeSessionById: (id) => { void openLiveSession(id); },

    setAnswer: (qid, text) => {
      set((s) => s.session ? { session: { ...s.session, answers: { ...s.session.answers, [qid]: text } } } : s);
      scheduleSave(qid);
    },
    setSelectedOptions: (qid, options) => {
      set((s) => s.session ? { session: { ...s.session, selectedOptions: { ...(s.session.selectedOptions ?? {}), [qid]: options } } } : s);
      scheduleSave(qid);
    },
    setMarked: (qid, marked) => {
      set((s) => s.session ? { session: { ...s.session, marked: { ...(s.session.marked ?? {}), [qid]: marked } } } : s);
      scheduleSave(qid);
    },
    setCodeAnswer: (qid, code, language) => {
      set((s) => s.session ? { session: { ...s.session, codeAnswers: { ...(s.session.codeAnswers ?? {}), [qid]: { code, language } } } } : s);
      scheduleSave(qid);
    },
    setIndex: (index) => set((s) => s.session ? { session: { ...s.session, index } } : s),
    tick: () => set((s) => s.session && !s.session.paused && !s.session.live
      ? { session: { ...s.session, elapsedSec: s.session.elapsedSec + 1 } } : s),

    setPaused: (paused) => {
      const session = get().session;
      if (!session) return;
      if (!session.live) { set({ session: { ...session, paused } }); return; }
      if (get().busy) return;
      set({ busy: paused ? "Pausing…" : "Resuming…" });
      void (async () => {
        try {
          await flushAnswerSaves();
          const { item: dto } = paused
            ? await practiceApi.pauseSession(session.id)
            : await practiceApi.resumeSession(session.id);
          const current = get().session;
          if (current?.id === session.id) {
            const refreshed = toActiveSession(dto, current.config);
            set({
              busy: null,
              session: { ...refreshed, index: current.index, answers: current.answers,
                selectedOptions: current.selectedOptions, marked: current.marked,
                codeAnswers: current.codeAnswers, revisions: current.revisions },
            });
          } else set({ busy: null });
          get().bumpLive();
        } catch (error) {
          set({ busy: null });
          get().showToast(errMessage(error));
        }
      })();
    },
    pauseAndExit: () => {
      const session = get().session;
      set({ pauseOpen: false });
      if (!session?.live) {
        set({ workspace: null, session: null });
        get().showToast("Session paused — resume it from the overview card.");
        return;
      }
      if (get().busy) return;
      set({ busy: "Pausing…" });
      void (async () => {
        try {
          await flushAnswerSaves();
          if (!isPausedStatus(session.status)) await practiceApi.pauseSession(session.id);
          set({ busy: null, workspace: null, session: null });
          get().bumpLive();
          get().showToast("Session paused — resume it from Continue Your Preparation.");
        } catch (error) {
          set({ busy: null });
          get().showToast(errMessage(error));
        }
      })();
    },
    showFollowUp: (qid) => set((s) => s.session ? { session: { ...s.session, followUpsShown: { ...s.session.followUpsShown, [qid]: true } } } : s),
    setRound: (round) => set((s) => s.session ? { session: { ...s.session, round } } : s),

    endSession: () => {
      const s = get().session; if (!s) return;
      if (!s.live) {
        const durationMin = Math.max(1, Math.round(s.elapsedSec / 60)) || s.config.durationMin;
        const report = buildFeedback(s.id, s.title, s.questions, s.answers, durationMin);
        const avg = Math.round(report.criteria.reduce((a, c) => a + (c.score ?? 0), 0) / report.criteria.length);
        set((st) => ({
          feedback: report, workspace: "feedback", endOpen: false, session: null,
          history: [{ id: s.id, title: s.title, type: s.config.type, date: "Dec 24, 2026", durationMin, rating: avg, status: "Completed" as const, questions: s.questions.length }, ...st.history],
        }));
        return;
      }
      if (get().busy) return;
      set({ busy: "Submitting…" });
      void (async () => {
        try {
          await flushAnswerSaves();
          const { item: dto } = await practiceApi.submitSession(s.id);
          set({
            feedback: toFeedbackReport(dto), workspace: "feedback",
            endOpen: false, session: null, busy: null,
          });
          get().bumpLive();
        } catch (error) {
          set({ busy: null, endOpen: false });
          get().showToast(`Could not submit session: ${errMessage(error)}`);
        }
      })();
    },
    closeWorkspace: () => set({ workspace: null, session: null }),
    viewFeedback: (id) => {
      if (get().mode === "live") { void openLiveSession(id); return; }
      set({ feedback: id === seededFeedback.sessionId ? seededFeedback : { ...seededFeedback, sessionId: id }, workspace: "feedback", sessionDetailId: null });
    },
    setPrivacy: (privacy) => set({ privacy }),

    enterLiveMode: () => {
      if (get().mode === "live") return;
      set({
        ...emptyLive, mode: "live", demoState: "none",
        history: [], scheduled: [], savedIds: [], checklist: [],
        session: null, workspace: null, feedback: emptyFeedback,
        saveState: "idle", savedAt: null,
      });
    },
    exitLiveMode: () => {
      if (get().mode === "demo") return;
      set({
        ...emptyLive, mode: "demo",
        history: recentSessions, scheduled: upcomingSeed,
        savedIds: ["Q-JS-01", "Q-PG-01", "Q-SD-01"], checklist: checklistSeed,
        session: null, workspace: null, feedback: seededFeedback,
      });
    },
    setLive: (patch) => set(patch as Partial<State>),
    bumpLive: () => set((s) => ({ liveVersion: s.liveVersion + 1 })),
  };
});

/** Persist every pending debounced answer now (before pause/submit/nav). */
export async function flushAnswerSaves(): Promise<void> {
  const pending = [...dirtyQuestions];
  for (const qid of pending) {
    const timer = saveTimers.get(qid);
    if (timer) { clearTimeout(timer); saveTimers.delete(qid); }
  }
  await Promise.all([
    ...pending.map((qid) => saveQuestionImpl(qid)),
    ...savingPromises.values(),
  ]);
}
