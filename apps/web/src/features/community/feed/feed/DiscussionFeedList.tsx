"use client";
import { ApiError } from "@/lib/api";
import { useDiscussionFeed } from "../hooks/useDiscussionFeed";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import { Btn, Card } from "../components/feed-ui";
import { DiscussionCard } from "./DiscussionCard";

export function DiscussionFeedList() {
  const feed = useDiscussionFeed();
  const { view, set, clearFilters, tab } = useFeedStore();
  const { visible, hasMore } = feed;

  if (feed.authTab && !feed.signedIn && !feed.meLoading) {
    return (
      <Card className="py-12 text-center">
        <p className="text-3xl" aria-hidden>🔒</p>
        <h2 className="mt-2 font-display text-lg font-bold text-ink">
          Sign in to see your {tab === "saved" ? "saved discussions" : "following feed"}
        </h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
          Published discussions are open to everyone — this tab is personal to your account.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Btn variant="primary" onClick={() => set({ signInPrompt: true })}>Sign in</Btn>
          <Btn onClick={() => set({ tab: "for-you" })}>Browse For You</Btn>
        </div>
      </Card>
    );
  }
  if (feed.isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading discussions">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl border border-border bg-surface-subtle" />
        ))}
      </div>
    );
  }
  if (feed.error) {
    const unauthorized = feed.error instanceof ApiError && feed.error.isUnauthorized;
    return (
      <Card className="py-12 text-center">
        <p className="text-3xl" aria-hidden>⚠️</p>
        <h2 className="mt-2 font-display text-lg font-bold text-ink">
          {unauthorized ? "Sign in to continue" : "Could not load discussions"}
        </h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
          {unauthorized
            ? "Your session may have expired. Sign in again to see this feed."
            : "The community service did not respond. Your filters are kept — retry when ready."}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          {unauthorized
            ? <Btn variant="primary" onClick={() => set({ signInPrompt: true })}>Sign in</Btn>
            : <Btn variant="primary" onClick={() => void feed.refetch()}>Retry</Btn>}
        </div>
      </Card>
    );
  }
  if (visible.length === 0) {
    return (
      <Card className="py-12 text-center">
        <p className="text-3xl" aria-hidden>💬</p>
        <h2 className="mt-2 font-display text-lg font-bold text-ink">No discussions match</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Try a different search or clear the filters — or start the conversation yourself.</p>
        <div className="mt-4 flex justify-center gap-2">
          <Btn onClick={clearFilters}>Clear filters</Btn>
          <Btn variant="primary" onClick={() => set(feed.signedIn ? { drawer: "new" } : { signInPrompt: true })}>New Discussion</Btn>
        </div>
      </Card>
    );
  }
  return (
    <div>
      <p className="mb-3 text-sm text-muted">
        {feed.searching ? "Search results" : "Showing"} {visible.length} discussion{visible.length === 1 ? "" : "s"}
        {hasMore ? " — more available below" : ""}
      </p>
      <div className={view === "grid" ? "grid gap-4 md:grid-cols-2" : "space-y-4"}>
        {visible.map((d) => <DiscussionCard key={d.id} d={d} />)}
      </div>
      {hasMore ? (
        <div className="mt-5 text-center">
          <Btn disabled={feed.isFetchingNextPage} onClick={() => void feed.fetchNextPage()}>
            {feed.isFetchingNextPage ? "Loading…" : "Load more discussions"}
          </Btn>
        </div>
      ) : null}
    </div>
  );
}
