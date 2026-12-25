"use client";
// Zustand holds UI state only. Server state (feed, topics, stats, votes,
// bookmarks) lives in TanStack Query via hooks/useCommunity.
import { create } from "zustand";
import {
  DEFAULT_FILTERS, type AdvancedFilters, type Author,
  type Discussion, type DiscussionType, type FeedSort, type FeedTab,
} from "../types/discussion.types";

export type FeedDrawer = "new" | "filters" | "topics" | "author" | null;
export type FeedDialog = "share" | "report" | "delete" | "manage-topics" | null;

interface FeedState {
  tab: FeedTab; sort: FeedSort; view: "list" | "grid"; query: string;
  typeFilter: "all" | DiscussionType;
  /** Category slug filter ("all" = none). */
  topicFilter: string;
  /** Tag slug filter ("" = none). */
  tagFilter: string;
  advanced: AdvancedFilters;
  drawer: FeedDrawer; dialog: FeedDialog;
  /** UI selection snapshots for dialogs/drawers (not a data cache). */
  activeDiscussion: Discussion | null; activeAuthor: Author | null;
  newType: DiscussionType; toast: string; signInPrompt: boolean;
  set: (p: Partial<FeedState>) => void;
  clearFilters: () => void; notify: (msg: string) => void;
}

export const useFeedStore = create<FeedState>((set, get) => ({
  tab: "for-you", sort: "recommended", view: "list", query: "",
  typeFilter: "all", topicFilter: "all", tagFilter: "",
  advanced: DEFAULT_FILTERS,
  drawer: null, dialog: null,
  activeDiscussion: null, activeAuthor: null,
  newType: "question", toast: "", signInPrompt: false,
  set: (p) => set(p),
  clearFilters: () => set({
    query: "", typeFilter: "all", topicFilter: "all", tagFilter: "",
    advanced: DEFAULT_FILTERS,
  }),
  notify: (msg) => {
    set({ toast: msg });
    setTimeout(() => { if (get().toast === msg) set({ toast: "" }); }, 4000);
  },
}));
