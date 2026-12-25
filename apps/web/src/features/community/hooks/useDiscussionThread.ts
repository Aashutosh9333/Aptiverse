"use client";
import { useEffect } from "react";
import { useCommunityStore } from "../store/community-ui.store";
import { useThreadData } from "./useCommunity";
/** Opens the thread (slug or id) in the UI store and reads server state. */
export function useDiscussionThread(threadId: string) {
  const openThread = useCommunityStore((s) => s.openThread);
  useEffect(() => { openThread(threadId); }, [threadId, openThread]);
  const data = useThreadData();
  return {
    ...data,
    discussion: data.discussion,
    viewState: data.isLoading ? "loading" as const
      : data.error ? "error" as const : "ready" as const,
  };
}
