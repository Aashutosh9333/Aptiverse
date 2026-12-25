"use client";
import { useCommunityStore } from "../store/community-ui.store";
import { countReplies } from "../utils/flattenReplyTree";
import type { Answer } from "../types/answer.types";
export function useDiscussionReplies(answer: Answer) {
  const expanded = useCommunityStore((s) => s.expandedReplies[answer.id] ?? false);
  const visible = useCommunityStore((s) => s.visibleReplies[answer.id] ?? 2);
  const set = useCommunityStore((s) => s.set);
  const total = countReplies(answer.replies);
  return {
    expanded, visible, total,
    toggle: () => set({ expandedReplies: { ...useCommunityStore.getState().expandedReplies, [answer.id]: !expanded } }),
    loadMore: () => set({ visibleReplies: { ...useCommunityStore.getState().visibleReplies, [answer.id]: visible + 5 } }),
  };
}
