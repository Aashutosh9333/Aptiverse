"use client";
import { useCommunityActions } from "../../hooks/useCommunity";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import type { Discussion } from "../types/discussion.types";
export function useDiscussionActions() {
  const s = useFeedStore();
  const actions = useCommunityActions();
  return {
    vote: (d: Discussion, value: 1 | -1) => actions.voteThread(d, value),
    toggleSave: (d: Discussion) => actions.toggleBookmark(d),
    openShare: (d: Discussion) => s.set({ activeDiscussion: d, dialog: "share" }),
    openReport: (d: Discussion) => {
      if (actions.requireAuth()) s.set({ activeDiscussion: d, dialog: "report" });
    },
    openDelete: (d: Discussion) => s.set({ activeDiscussion: d, dialog: "delete" }),
    openAuthor: (d: Discussion) => s.set({ activeAuthor: d.author, drawer: "author" }),
  };
}
