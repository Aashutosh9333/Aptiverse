"use client";
import { useThreadActions, useThreadData } from "./useCommunity";
export type SubscriptionLevel = "all" | "answers" | "mentions";
export function useDiscussionSubscription() {
  const { discussion } = useThreadData();
  const actions = useThreadActions();
  const level = (discussion?.subscribedLevel as SubscriptionLevel | null) ?? null;
  return {
    following: Boolean(level), level,
    toggle: () => void actions.setSubscription(level ? null : "all"),
    setLevel: (next: SubscriptionLevel) => void actions.setSubscription(next),
  };
}
