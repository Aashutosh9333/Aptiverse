"use client";
import { useCommunityStore } from "../store/community-ui.store";
import { useThreadData, useThreadHistory } from "./useCommunity";
export function useDiscussionRevisions() {
  const drawer = useCommunityStore((s) => s.drawer);
  const { discussion } = useThreadData();
  const history = useThreadHistory(discussion?.id ?? "", drawer === "revisions");
  return history.revisions;
}
export function useDiscussionRevisionsState() {
  const drawer = useCommunityStore((s) => s.drawer);
  const { discussion } = useThreadData();
  return useThreadHistory(discussion?.id ?? "", drawer === "revisions");
}
