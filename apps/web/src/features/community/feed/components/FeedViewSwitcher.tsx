"use client";
import { useFeedStore } from "../store/discussion-feed-ui.store";
export function FeedViewSwitcher() {
  const { view, set } = useFeedStore();
  return (
    <div className="inline-flex rounded-[10px] border border-border p-0.5" role="group" aria-label="Feed layout">
      {(["list", "grid"] as const).map((v) => (
        <button key={v} onClick={() => set({ view: v })} aria-pressed={view === v}
          className={`rounded-lg px-3 py-1.5 text-sm ${view === v ? "bg-pill font-medium text-primary-strong" : "text-muted"}`}>
          {v === "list" ? "☰ List" : "▦ Grid"}
        </button>
      ))}
    </div>
  );
}
