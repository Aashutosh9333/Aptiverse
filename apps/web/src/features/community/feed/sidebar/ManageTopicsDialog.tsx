"use client";
import { useTopicFollowing } from "../hooks/useTopicFollowing";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import { Btn, DialogShell } from "../components/feed-ui";
export function ManageTopicsDialog() {
  const { topics, isFollowing, toggleFollow } = useTopicFollowing();
  const set = useFeedStore((s) => s.set);
  return (
    <DialogShell title="Manage Followed Topics" onClose={() => set({ dialog: null })}>
      <p className="text-sm text-muted">Followed topics shape your Following feed. Changes save to your account immediately.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {topics.map((t) => (
          <button key={t.slug} onClick={() => toggleFollow(t.slug)} aria-pressed={isFollowing(t.slug)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${isFollowing(t.slug) ? "bg-primary-filled text-white" : "bg-surface-subtle text-muted"}`}>
            {t.name}
          </button>
        ))}
        {topics.length === 0 ? <p className="text-sm text-muted">No topics available yet.</p> : null}
      </div>
      <div className="mt-5 text-right"><Btn variant="primary" onClick={() => set({ dialog: null })}>Done</Btn></div>
    </DialogShell>
  );
}
