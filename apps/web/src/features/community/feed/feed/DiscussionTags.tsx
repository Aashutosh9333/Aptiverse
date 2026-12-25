"use client";
import { useFeedStore } from "../store/discussion-feed-ui.store";
export function DiscussionTags({ tags, tagSlugs }: { tags: string[]; tagSlugs?: string[] }) {
  const set = useFeedStore((s) => s.set);
  return (
    <div className="flex flex-wrap gap-2">
      {tags.map((t, i) => (
        <button key={`${t}-${i}`} onClick={() => set({ tagFilter: tagSlugs?.[i] ?? t })}
          className="rounded-full bg-surface-subtle px-3 py-1 text-xs font-medium text-muted hover:bg-pill hover:text-primary-strong">{t}</button>
      ))}
    </div>
  );
}
