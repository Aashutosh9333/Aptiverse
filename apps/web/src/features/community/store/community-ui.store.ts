"use client";
// Zustand holds UI state only. Thread/posts/poll/votes are server state in
// TanStack Query (hooks/useCommunity); this store only tracks which thread
// is open plus dialogs, drawers, sorting and composer UI.
import { create } from "zustand";
import type { AnswerFilter, AnswerSort } from "../types/answer.types";
import type { CodeSnippet } from "../shared/types/community.types";
import type { ModerationAction } from "../services/community.api";

export type ThreadDialog =
  | "accept" | "change-accepted" | "remove-accepted" | "delete"
  | "expanded-code" | "share" | "report" | "discard-draft"
  | "lock" | "moderate" | "delete-thread" | null;
export type ThreadDrawer = "edit-discussion" | "revisions" | "participants" | null;

export interface ReportTarget { kind: "thread" | "post"; id: string; label: string }
export interface ModerationRequest {
  kind: "thread" | "post"; id: string;
  action: ModerationAction | "remove" | "restore"; label: string;
}

interface CommunityState {
  /** Route param (slug or id) of the open thread. */
  threadId: string;
  sort: AnswerSort; filter: AnswerFilter;
  dialog: ThreadDialog; drawer: ThreadDrawer;
  activeAnswerId: string | null; activeCode: CodeSnippet | null;
  shareAnchor: string; reportTarget: ReportTarget | null;
  moderationRequest: ModerationRequest | null;
  expandedReplies: Record<string, boolean>;
  visibleReplies: Record<string, number>;
  replyingTo: string | null;
  editingAnswerId: string | null; editingReplyId: string | null;
  toast: string; signInPrompt: boolean;
  set: (p: Partial<CommunityState>) => void;
  notify: (msg: string) => void;
  openThread: (threadId: string) => void;
}

export const useCommunityStore = create<CommunityState>((set, get) => ({
  threadId: "",
  sort: "helpful", filter: "all",
  dialog: null, drawer: null, activeAnswerId: null, activeCode: null,
  shareAnchor: "", reportTarget: null, moderationRequest: null,
  expandedReplies: {}, visibleReplies: {},
  replyingTo: null, editingAnswerId: null, editingReplyId: null,
  toast: "", signInPrompt: false,
  set: (p) => set(p),
  notify: (msg) => {
    set({ toast: msg });
    setTimeout(() => { if (get().toast === msg) set({ toast: "" }); }, 4000);
  },
  openThread: (threadId) => {
    if (get().threadId === threadId) return;
    set({
      threadId, dialog: null, drawer: null, replyingTo: null,
      editingAnswerId: null, editingReplyId: null, filter: "all",
      expandedReplies: {}, visibleReplies: {}, reportTarget: null,
      moderationRequest: null,
    });
  },
}));
