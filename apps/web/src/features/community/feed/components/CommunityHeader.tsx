"use client";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import { Btn } from "./feed-ui";
import { CommunityStats } from "./CommunityStats";
export function CommunityHeader() {
  const set = useFeedStore((s) => s.set);
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">Community</h1>
        <p className="mt-1 text-muted">Connect with developers, ask questions, share knowledge and grow together.</p>
        <CommunityStats />
      </div>
      <div className="flex gap-2">
        <Btn onClick={() => set({ tab: "saved" })}>Saved Discussions</Btn>
        <Btn variant="primary" onClick={() => set({ drawer: "new", newType: "discussion" })}>+ New Discussion</Btn>
      </div>
    </header>
  );
}
