"use client";
import { useCommunityActions, useMyFollowing, useTags } from "../../hooks/useCommunity";
/** Topics are API tags; following state comes from the server. */
export function useTopicFollowing() {
  const { topics, isLoading, error } = useTags();
  const { following } = useMyFollowing();
  const actions = useCommunityActions();
  const isFollowing = (slug: string) =>
    following.tagSlugs.includes(slug) ||
    Boolean(topics.find((t) => t.slug === slug)?.following);
  const withState = topics.map((t) => ({ ...t, following: isFollowing(t.slug) }));
  return {
    topics: withState, isLoading, error,
    trending: [...withState].sort((a, b) => b.discussionsThisWeek - a.discussionsThisWeek).slice(0, 6),
    isFollowing,
    toggleFollow: (slug: string) => actions.toggleFollowTag(slug, isFollowing(slug)),
    myTopics: withState.filter((t) => t.following),
  };
}
