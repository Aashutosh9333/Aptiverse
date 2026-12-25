"use client";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import type { AdvancedFilters, DiscussionStatus } from "../types/discussion.types";
import { Btn, DrawerShell, inputCls } from "../components/feed-ui";
export function DiscussionFiltersDrawer() {
  const { advanced, set, clearFilters } = useFeedStore();
  const patch = (p: Partial<AdvancedFilters>) => set({ advanced: { ...advanced, ...p } });
  return (
    <DrawerShell title="Filter Discussions" onClose={() => set({ drawer: null })}>
      <div className="space-y-5">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-ink">Status</span>
          <select value={advanced.status} onChange={(e) => patch({ status: e.target.value as "all" | DiscussionStatus })} className={inputCls}>
            <option value="all">Any status</option><option value="unanswered">Unanswered</option>
            <option value="answered">Answered</option><option value="accepted">Accepted answer</option>
            <option value="trending">Trending</option><option value="open">Open</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-ink">Minimum replies: {advanced.minReplies}</span>
          <input type="range" min={0} max={50} step={5} value={advanced.minReplies} onChange={(e) => patch({ minReplies: Number(e.target.value) })} className="w-full" />
        </label>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={advanced.pinnedOnly} onChange={(e) => patch({ pinnedOnly: e.target.checked })} className="h-4 w-4" />
          Only pinned discussions
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-ink">Posted within</span>
          <select value={advanced.timeRange} onChange={(e) => patch({ timeRange: e.target.value as AdvancedFilters["timeRange"] })} className={inputCls}>
            <option value="all">Any time</option><option value="today">Today</option>
            <option value="week">This week</option><option value="month">This month</option>
          </select>
        </label>
        <div className="flex justify-between pt-2">
          <Btn onClick={() => { clearFilters(); }}>Reset all</Btn>
          <Btn variant="primary" onClick={() => set({ drawer: null })}>Show results</Btn>
        </div>
      </div>
    </DrawerShell>
  );
}
