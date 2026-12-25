"use client";
import { useCategories } from "../../hooks/useCommunity";
import { useTopicFollowing } from "../hooks/useTopicFollowing";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import { DrawerShell } from "../components/feed-ui";
import { TopicFollowButton } from "../sidebar/TopicFollowButton";
export function ExploreTopicsDrawer() {
  const { topics } = useTopicFollowing();
  const { categories } = useCategories();
  const set = useFeedStore((s) => s.set);
  return (
    <DrawerShell title="Explore Topics" onClose={() => set({ drawer: null })}>
      <h3 className="mb-2 font-display text-base font-bold text-ink">Categories</h3>
      <ul className="space-y-3">
        {categories.map((c) => (
          <li key={c.slug} className="rounded-xl border border-border p-4">
            <button onClick={() => set({ topicFilter: c.slug, drawer: null })} className="text-left">
              <span className="font-semibold text-ink">{c.icon ? `${c.icon} ` : ""}{c.name}</span>
              {c.description ? <span className="block text-sm text-muted">{c.description}</span> : null}
              <span className="mt-1 block text-xs text-muted">{c.threadCount} discussions</span>
            </button>
          </li>
        ))}
        {categories.length === 0 ? <li className="text-sm text-muted">No categories yet.</li> : null}
      </ul>
      <h3 className="mb-2 mt-6 font-display text-base font-bold text-ink">Topics to follow</h3>
      <ul className="space-y-3">
        {topics.map((t) => (
          <li key={t.slug} className="rounded-xl border border-border p-4">
            <div className="flex items-start justify-between gap-2">
              <button onClick={() => set({ tagFilter: t.slug, drawer: null })} className="text-left">
                <span className="font-semibold text-ink">#{t.slug}</span>
                <span className="block text-sm text-muted">{t.name}</span>
                <span className="mt-1 block text-xs text-muted">{t.discussionsThisWeek} discussions</span>
              </button>
              <TopicFollowButton topicId={t.slug} />
            </div>
          </li>
        ))}
        {topics.length === 0 ? <li className="text-sm text-muted">No topics yet.</li> : null}
      </ul>
    </DrawerShell>
  );
}
