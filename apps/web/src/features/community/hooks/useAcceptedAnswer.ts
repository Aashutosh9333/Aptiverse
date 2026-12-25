"use client";
import { useCommunityStore } from "../store/community-ui.store";
import { useThreadActions, useThreadData } from "./useCommunity";
export function useAcceptedAnswer() {
  const { acceptedId } = useThreadData();
  const actions = useThreadActions();
  const set = useCommunityStore((s) => s.set);
  const apply = async (id: string | null) => {
    try {
      const res = await actions.accept(id);
      if (res !== null) set({ dialog: null, activeAnswerId: null });
    } catch { /* surfaced by mutation handler; dialog stays open */ }
  };
  return {
    acceptedId, apply,
    requestAccept: (id: string) => set({ activeAnswerId: id, dialog: acceptedId && acceptedId !== id ? "change-accepted" : "accept" }),
    requestRemove: (id: string) => set({ activeAnswerId: id, dialog: "remove-accepted" }),
  };
}
