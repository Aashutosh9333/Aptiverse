"use client";
import { useTopicFollowing } from "../hooks/useTopicFollowing";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import { Card } from "../components/feed-ui";
export function MyTopics() {
  const { myTopics } = useTopicFollowing();
  const set = useFeedStore((s) => s.set);
  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-ink">My Topics</h2>
        <button onClick={() => set({ dialog: "manage-topics" })} className="text-sm font-medium text-primary hover:underline">Manage Topics</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {myTopics.map((t) => (
          <button key={t.id} onClick={() => set({ tagFilter: t.slug })} className="rounded-full bg-surface-subtle px-3 py-1.5 text-sm text-ink hover:bg-pill">{t.name}</button>
        ))}
        {myTopics.length === 0 ? <p className="text-sm text-muted">No followed topics yet — follow tags to personalize your Following feed.</p> : null}
      </div>
    </Card>
  );
}
