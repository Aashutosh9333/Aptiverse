"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

// Dual-mode store: demo mode (persisted mock) + API mode (Phase 2 M10).
// When a real Better Auth session exists, state hydrates from PostgreSQL
// via /api/v1/users/me/state and every action also writes through the API.
export let apiMode = false;
export function setApiMode(v: boolean) { apiMode = v; }
// Write-through sync is optimistic locally, but a server failure must never
// be silent: it lands in `apiSyncError` (shown by AuthPanel) and a 401 ends
// API mode so later actions are honestly demo-only until re-login. The
// local change is kept (no rollback) — the message says so.
function sync(path: string, body?: unknown, method = "POST") {
  if (!apiMode || typeof fetch === "undefined") return;
  fetch(path, { method, credentials: "include", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined })
    .then(async (res) => {
      if (res.ok) { useMockStore.setState({ apiSyncError: null }); return; }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.status === 401) {
        setApiMode(false);
        useMockStore.setState({ apiSyncError: "Session expired — you are signed out of your real account. Changes from now on are demo-only until you log in again." });
      } else {
        useMockStore.setState({ apiSyncError: `Server sync failed (${data.error ?? `HTTP ${res.status}`}). The change is saved locally only, not on the server.` });
      }
    })
    .catch(() => useMockStore.setState({ apiSyncError: "Server sync failed (network). The change is saved locally only, not on the server." }));
}
export type Role = "learner" | "reviewer";
export interface MockUser { id: string; name: string; role: Role; title: string }
export const USERS: MockUser[] = [
  { id: "alex", name: "Alex Morgan", role: "learner", title: "Frontend Developer" },
  { id: "sarah", name: "Sarah Chen", role: "reviewer", title: "Technical Reviewer" },
];
export interface Note { id: string; title: string; body: string; notebook: string; tags: string[]; favorite: boolean; linkedLesson?: string; deleted: boolean; updatedAt: string }
export interface Collection { id: string; name: string; resourceIds: string[] }
export interface Revision { n: number; prUrl: string; summary: string; artifacts: string; acSelf: number; submittedAt: string }
export interface Feedback { id: string; category: string; text: string; resolved: boolean; response?: string }
export interface Submission {
  id: string; taskId: string; contributorId: string;
  status: "claimed" | "submitted" | "under-review" | "changes-requested" | "accepted" | "rejected";
  revisions: Revision[]; feedback: Feedback[]; criteria: boolean[]; reviewerId?: string;
}
export interface Evidence {
  id: string; submissionId: string; taskId: string; revision: number;
  reviewer: string; criteriaPassed: number; issuedAt: string;
  visibility: "Private" | "Shared" | "Public"; shareRevoked: boolean; inPortfolio: boolean;
}
export interface Notification { id: string; text: string; href: string; read: boolean }

interface MockState {
  /** Last write-through sync failure (not persisted); null when healthy. */
  apiSyncError: string | null;
  version: number;
  currentUserId: string;
  enrolled: string[];
  completedLessons: string[];
  bookmarks: string[];
  notes: Note[];
  savedResources: string[];
  collections: Collection[];
  savedTasks: string[];
  submissions: Submission[];
  evidence: Evidence[];
  notifications: Notification[];
  dailyGoalDone: boolean;
  switchUser: (id: string) => void;
  enroll: (path: string) => void;
  completeLesson: (id: string) => void;
  toggleBookmark: (id: string) => void;
  upsertNote: (note: Note) => void;
  deleteNote: (id: string) => void;
  restoreNote: (id: string) => void;
  toggleSavedResource: (id: string) => void;
  createCollection: (name: string) => string;
  addToCollection: (collectionId: string, resourceId: string) => void;
  toggleSavedTask: (id: string) => void;
  claimTask: (taskId: string) => { ok: boolean; reason?: string; submissionId?: string };
  submitRevision: (submissionId: string, rev: Omit<Revision, "n" | "submittedAt">) => void;
  respondFeedback: (submissionId: string, feedbackId: string, response: string) => void;
  reviewDecision: (submissionId: string, decision: "accepted" | "changes-requested" | "rejected", criteria: boolean[], feedbackText: string) => { ok: boolean; reason?: string; evidenceId?: string };
  setVisibility: (evidenceId: string, v: Evidence["visibility"]) => void;
  revokeShare: (evidenceId: string) => void;
  togglePortfolio: (evidenceId: string) => void;
  markNotificationsRead: () => void;
  setDailyGoalDone: (v: boolean) => void;
  resetDemo: () => void;
  hydrateFromServer: (data: Record<string, unknown>) => void;
}

const seedNotes: Note[] = [
  { id: "note-closures", title: "JavaScript Closures", body: "A closure is a function that remembers variables from its lexical scope.", notebook: "JavaScript", tags: ["closures", "interview"], favorite: true, linkedLesson: "closures", deleted: false, updatedAt: "2026-12-24" },
  { id: "note-interview", title: "Interview Questions", body: "Explain closures with a counter example.", notebook: "Career", tags: ["interview"], favorite: false, deleted: false, updatedAt: "2026-12-23" },
];
const initial = {
  version: 1,
  currentUserId: "alex",
  enrolled: ["javascript"],
  completedLessons: [] as string[],
  bookmarks: [] as string[],
  notes: seedNotes,
  savedResources: [] as string[],
  collections: [{ id: "col-js", name: "JavaScript Deep Dive", resourceIds: [] }] as Collection[],
  savedTasks: [] as string[],
  submissions: [] as Submission[],
  evidence: [] as Evidence[],
  notifications: [
    { id: "n1", text: "Continue JavaScript Closures lesson", href: "/learn/javascript/closures", read: false },
    { id: "n2", text: "New Level 1 task APT-104 is available", href: "/tasks/apt-104", read: false },
  ] as Notification[],
  dailyGoalDone: false,
};

let seq = 100;
const nextId = (prefix: string) => `${prefix}-${++seq}-${Date.now().toString(36)}`;

export const useMockStore = create<MockState>()(
  persist(
    (set, get) => ({
      ...initial,
      apiSyncError: null,
      switchUser: (id) => set({ currentUserId: id }),
      enroll: (path) => { sync(`/api/v1/courses/${path}/enroll`); set((s) => s.enrolled.includes(path) ? s : { enrolled: [...s.enrolled, path] }); },
      completeLesson: (id) => { sync(`/api/v1/lessons/${id}/complete`); set((s) => s.completedLessons.includes(id) ? s : {
        completedLessons: [...s.completedLessons, id],
        notifications: [{ id: nextId("n"), text: `Lesson completed: ${id}`, href: "/home", read: false }, ...s.notifications],
      }); },
      toggleBookmark: (id) => { sync(`/api/v1/lessons/${id}/bookmark`); set((s) => ({ bookmarks: s.bookmarks.includes(id) ? s.bookmarks.filter((b) => b !== id) : [...s.bookmarks, id] })); },
      upsertNote: (note) => set((s) => ({ notes: s.notes.some((n) => n.id === note.id) ? s.notes.map((n) => n.id === note.id ? note : n) : [note, ...s.notes] })),
      deleteNote: (id) => set((s) => ({ notes: s.notes.map((n) => n.id === id ? { ...n, deleted: true } : n) })),
      restoreNote: (id) => set((s) => ({ notes: s.notes.map((n) => n.id === id ? { ...n, deleted: false } : n) })),
      toggleSavedResource: (id) => set((s) => ({ savedResources: s.savedResources.includes(id) ? s.savedResources.filter((r) => r !== id) : [...s.savedResources, id] })),
      createCollection: (name) => { sync("/api/v1/collections", { title: name }); const id = nextId("col"); set((s) => ({ collections: [...s.collections, { id, name, resourceIds: [] }] })); return id; },
      addToCollection: (cid, rid) => set((s) => ({ collections: s.collections.map((c) => c.id === cid && !c.resourceIds.includes(rid) ? { ...c, resourceIds: [...c.resourceIds, rid] } : c), savedResources: s.savedResources.includes(rid) ? s.savedResources : [...s.savedResources, rid] })),
      toggleSavedTask: (id) => set((s) => ({ savedTasks: s.savedTasks.includes(id) ? s.savedTasks.filter((t) => t !== id) : [...s.savedTasks, id] })),
      claimTask: (taskId) => {
        const s = get();
        const existing = s.submissions.find((x) => x.taskId === taskId && x.contributorId === s.currentUserId && x.status !== "rejected");
        if (existing) return { ok: false, reason: "You already claimed this task.", submissionId: existing.id };
        const id = `SUB-${taskId.replace(/\D/g, "") || "1"}${s.submissions.length + 1}`;
        sync(`/api/v1/tasks/${taskId}/claim`); set({ submissions: [...s.submissions, { id, taskId, contributorId: s.currentUserId, status: "claimed", revisions: [], feedback: [], criteria: Array(10).fill(false) }] });
        return { ok: true, submissionId: id };
      },
      submitRevision: (submissionId, rev) => { sync(`/api/v1/submissions/${submissionId}/revisions`, rev); set((s) => ({
        submissions: s.submissions.map((x) => x.id === submissionId
          ? { ...x, status: "submitted" as const, revisions: [...x.revisions, { ...rev, n: x.revisions.length + 1, submittedAt: new Date().toISOString().slice(0, 10) }] }
          : x),
        notifications: [{ id: nextId("n"), text: `Revision submitted for ${submissionId}`, href: `/submissions/${submissionId.toLowerCase()}`, read: false }, ...s.notifications],
      })); },
      respondFeedback: (submissionId, feedbackId, response) => { sync(`/api/v1/submissions/${submissionId}/feedback-responses`, { feedbackId, response }); set((s) => ({
        submissions: s.submissions.map((x) => x.id === submissionId
          ? { ...x, feedback: x.feedback.map((f) => f.id === feedbackId ? { ...f, response } : f) } : x),
      })); },
      reviewDecision: (submissionId, decision, criteria, feedbackText) => {
        const s = get();
        const user = USERS.find((u) => u.id === s.currentUserId);
        const sub = s.submissions.find((x) => x.id === submissionId);
        if (!sub) return { ok: false, reason: "Submission not found." };
        if (!apiMode && (!user || user.role !== "reviewer")) return { ok: false, reason: "Only a reviewer account can decide. Switch to Sarah Chen (demo) or log in as a reviewer." };
        if (!apiMode && sub.contributorId === s.currentUserId) return { ok: false, reason: "Self-review is not allowed." };
        if (sub.status === "accepted") return { ok: false, reason: "Already accepted. Evidence already issued." };
        if (decision === "accepted" && criteria.filter(Boolean).length < 10)
          return { ok: false, reason: "All 10 criteria must pass before acceptance." };
        if (decision !== "accepted" && !feedbackText.trim())
          return { ok: false, reason: "Actionable feedback is required for this decision." };
        const updated: Submission = {
          ...sub, status: decision, criteria, reviewerId: s.currentUserId,
          feedback: feedbackText.trim()
            ? [...sub.feedback, { id: nextId("F"), category: "Technical", text: feedbackText.trim(), resolved: decision === "accepted" }]
            : sub.feedback,
        };
        let evidenceId: string | undefined;
        let evidence = s.evidence;
        if (decision === "accepted" && !s.evidence.some((e) => e.submissionId === submissionId)) {
          evidenceId = `EVD-${submissionId.replace(/\D/g, "")}`;
          evidence = [...evidence, {
            id: evidenceId, submissionId, taskId: sub.taskId,
            revision: sub.revisions.length, reviewer: user?.name ?? "Reviewer",
            criteriaPassed: criteria.filter(Boolean).length,
            issuedAt: new Date().toISOString().slice(0, 10),
            visibility: "Private", shareRevoked: false, inPortfolio: false,
          }];
        } else if (decision === "accepted") {
          evidenceId = s.evidence.find((e) => e.submissionId === submissionId)?.id;
        }
        sync(`/api/v1/reviews/${submissionId}/decision`, { decision, criteria, feedback: feedbackText });
        set({
          submissions: s.submissions.map((x) => x.id === submissionId ? updated : x),
          evidence,
          notifications: [{ id: nextId("n"), text: `Review decision: ${decision} for ${submissionId}`, href: evidenceId ? `/evidence/${evidenceId.toLowerCase()}` : `/submissions/${submissionId.toLowerCase()}`, read: false }, ...s.notifications],
        });
        return { ok: true, evidenceId };
      },
      setVisibility: (evidenceId, v) => { sync(`/api/v1/evidence/${evidenceId}/visibility`, { visibility: v }, "PATCH"); set((s) => ({ evidence: s.evidence.map((e) => e.id === evidenceId ? { ...e, visibility: v, shareRevoked: v === "Private" ? e.shareRevoked : false } : e) })); },
      revokeShare: (evidenceId) => { sync(`/api/v1/evidence/${evidenceId}/revoke`); set((s) => ({ evidence: s.evidence.map((e) => e.id === evidenceId ? { ...e, visibility: "Private" as const, shareRevoked: true } : e) })); },
      togglePortfolio: (evidenceId) => set((s) => ({ evidence: s.evidence.map((e) => e.id === evidenceId ? { ...e, inPortfolio: !e.inPortfolio } : e) })),
      markNotificationsRead: () => { sync("/api/v1/notifications/read-all"); set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })); },
      setDailyGoalDone: (v) => set({ dailyGoalDone: v }),
      resetDemo: () => set({ ...initial }),
      hydrateFromServer: (data) => {
        const d = data as {
          enrolled?: string[]; completedLessons?: string[]; bookmarks?: string[];
          savedResources?: string[];
          collections?: { id: string; title: string; items: string[] }[];
          submissions?: { id: string; taskId: string | null; contributorId: string; projectEnrollment?: { project: { slug: string; title: string } } | null; status: Submission["status"]; criteria: boolean[];
            revisions: { n: number; prUrl: string | null; repositoryUrl?: string | null; summary: string; artifacts: string; acSelf: number; createdAt: string }[];
            feedback: { id: string; category: string; text: string; resolved: boolean; response?: string }[];
            evidence?: { id: string; taskId: string | null; projectId?: string | null; revision: number; reviewerName: string; criteriaPassed: number; visibility: Evidence["visibility"]; shareRevoked: boolean; inPortfolio: boolean; createdAt: string } | null }[];
          notifications?: { id: string; text: string; href: string; read: boolean }[];
        };
        set({
          enrolled: d.enrolled?.length ? d.enrolled : get().enrolled,
          completedLessons: d.completedLessons ?? [],
          bookmarks: d.bookmarks ?? [],
          savedResources: d.savedResources ?? [],
          collections: d.collections?.length ? d.collections.map((c) => ({ id: c.id, name: c.title, resourceIds: c.items })) : get().collections,
          submissions: (d.submissions ?? []).map((s) => ({
            id: s.id, taskId: s.taskId ?? s.projectEnrollment?.project.slug ?? s.id, contributorId: s.contributorId, status: s.status, criteria: s.criteria,
            revisions: s.revisions.map((r) => ({ n: r.n, prUrl: r.prUrl ?? r.repositoryUrl ?? "", summary: r.summary, artifacts: r.artifacts, acSelf: r.acSelf, submittedAt: r.createdAt.slice(0, 10) })),
            feedback: s.feedback,
          })),
          evidence: (d.submissions ?? []).filter((s) => s.evidence).map((s) => ({
            id: s.evidence!.id, submissionId: s.id, taskId: s.evidence!.taskId ?? s.evidence!.projectId ?? s.id, revision: s.evidence!.revision,
            reviewer: s.evidence!.reviewerName, criteriaPassed: s.evidence!.criteriaPassed,
            issuedAt: s.evidence!.createdAt.slice(0, 10), visibility: s.evidence!.visibility,
            shareRevoked: s.evidence!.shareRevoked, inPortfolio: s.evidence!.inPortfolio,
          })),
          notifications: d.notifications?.length ? d.notifications : get().notifications,
        });
      },
    }),
    {
      name: "aptiverse-mock-v1",
      version: 1,
      // Transient error state must not survive a reload.
      partialize: (s) => {
        const { apiSyncError: _transient, ...rest } = s;
        return rest;
      },
      migrate: (persisted) => {
        const p = persisted as Partial<MockState> | undefined;
        if (!p || p.version !== 1) return { ...initial } as MockState;
        return { ...initial, ...p } as MockState;
      },
    },
  ),
);

export function currentUser(s: { currentUserId: string }): MockUser {
  return USERS.find((u) => u.id === s.currentUserId) ?? USERS[0];
}
