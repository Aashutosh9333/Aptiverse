"use client";
import { useTopicFollowing } from "../hooks/useTopicFollowing";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import { Card } from "../components/feed-ui";
import { TopicFollowButton } from "./TopicFollowButton";
export function TrendingTopics() {
  const { trending } = useTopicFollowing();
  const set = useFeedStore((s) => s.set);
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Trending Topics</h2>
      <ul className="mt-3 space-y-3">
        {trending.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-2">
            <button onClick={() => set({ tagFilter: t.slug })} className="text-left">
              <span className="block text-sm font-semibold text-ink">#{t.slug}</span>
              <span className="block text-xs text-muted">{t.discussionsThisWeek} discussions</span>
            </button>
            <TopicFollowButton topicId={t.id} />
          </li>
        ))}
      </ul>
      <button onClick={() => set({ drawer: "topics" })} className="mt-4 text-sm font-medium text-primary hover:underline">Explore All Topics →</button>
    </Card>
  );
}
