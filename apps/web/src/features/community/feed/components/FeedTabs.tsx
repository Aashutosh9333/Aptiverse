"use client";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import type { FeedTab } from "../types/discussion.types";
import { TAB_TO_SORT } from "../utils/resolveFeedRanking";
const TABS: { id: FeedTab; label: string }[] = [
  { id: "for-you", label: "For You" }, { id: "latest", label: "Latest" },
  { id: "trending", label: "Trending" }, { id: "popular", label: "Popular" },
  { id: "unanswered", label: "Unanswered" },
  { id: "following", label: "Following" }, { id: "saved", label: "Saved" },
];
export function FeedTabs() {
  const { tab, set } = useFeedStore();
  return (
    <nav aria-label="Feed" className="flex flex-wrap gap-5 border-b border-border">
      {TABS.map((t) => (
        <button key={t.id} aria-current={tab === t.id ? "page" : undefined}
          onClick={() => set({ tab: t.id, ...(TAB_TO_SORT[t.id] ? { sort: TAB_TO_SORT[t.id] } : {}) })}
          className={`-mb-px border-b-2 pb-2 text-sm font-medium ${tab === t.id ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>
          {t.label}
        </button>
      ))}
    </nav>
  );
}
