"use client";
import { useMemo } from "react";
import { useCommunityStore } from "../store/community-ui.store";
import { useThreadData } from "./useCommunity";
export function useDiscussionAnswers() {
  const { answers, acceptedId } = useThreadData();
  const sort = useCommunityStore((s) => s.sort);
  const filter = useCommunityStore((s) => s.filter);
  return useMemo(() => {
    let list = [...answers];
    if (filter === "accepted") list = list.filter((a) => a.id === acceptedId);
    if (filter === "answers") list = list.filter((a) => a.kind === "answer");
    if (sort === "helpful") list.sort((a, b) => b.upvotes - a.upvotes);
    if (sort === "newest") list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (sort === "oldest") list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (acceptedId) list.sort((a, b) => (a.id === acceptedId ? -1 : b.id === acceptedId ? 1 : 0));
    return list;
  }, [answers, sort, filter, acceptedId]);
}
