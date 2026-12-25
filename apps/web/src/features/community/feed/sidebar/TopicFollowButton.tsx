"use client";
import { useTopicFollowing } from "../hooks/useTopicFollowing";
export function TopicFollowButton({ topicId }: { topicId: string }) {
  const { isFollowing, toggleFollow } = useTopicFollowing();
  const on = isFollowing(topicId);
  return (
    <button onClick={() => toggleFollow(topicId)} aria-pressed={on}
      className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${on ? "bg-pill text-primary-strong" : "bg-surface-subtle text-muted hover:bg-pill"}`}>
      {on ? "Following" : "Follow"}
    </button>
  );
}
