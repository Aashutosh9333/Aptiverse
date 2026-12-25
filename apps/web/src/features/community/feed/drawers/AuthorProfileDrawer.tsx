"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { communityApi } from "../../services/community.api";
import { toDiscussion, unwrapThreadCard } from "../../services/community.adapters";
import { useCommunityActions, useMe, useMyFollowing } from "../../hooks/useCommunity";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import { Avatar, Btn, DrawerShell } from "../components/feed-ui";

export function AuthorProfileDrawer() {
  const { activeAuthor, set } = useFeedStore();
  const { user } = useMe();
  const { following } = useMyFollowing();
  const actions = useCommunityActions();
  const author = activeAuthor;
  const theirs = useQuery({
    queryKey: ["community", "author-threads", author?.id],
    queryFn: async () => {
      const res = await communityApi.search({ q: author!.name, limit: 20 });
      return res.results.map(unwrapThreadCard)
        .filter((c) => c !== null && c.author.id === author!.id)
        .map((c) => toDiscussion(c!, user?.id));
    },
    enabled: Boolean(author), retry: false,
  });
  if (!author) return null;
  const isFollowing = following.userIds.includes(author.id);
  const isSelf = user?.id === author.id;
  return (
    <DrawerShell title="Author Profile" onClose={() => set({ drawer: null })}>
      <div className="flex items-center gap-3">
        <Avatar initials={author.initials} size="lg" />
        <div>
          <h3 className="font-display text-lg font-bold text-ink">{author.name}</h3>
          <p className="text-sm text-muted">{author.role}</p>
        </div>
      </div>
      <h4 className="mt-5 font-semibold text-ink">Recent discussions</h4>
      <ul className="mt-2 space-y-2">
        {(theirs.data ?? []).map((d) => (
          <li key={d.id}><Link href={`/community/${d.slug}`} className="text-sm font-medium text-primary hover:underline">{d.title}</Link></li>
        ))}
        {theirs.isLoading ? <li className="text-sm text-muted">Loading…</li> : null}
        {!theirs.isLoading && (theirs.data ?? []).length === 0
          ? <li className="text-sm text-muted">No published discussions found for this author.</li> : null}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        {author.handle ? (
          <Link href={`/p/${author.handle}`} className="inline-flex items-center rounded-[10px] border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle">
            View public profile
          </Link>
        ) : null}
        {!isSelf ? (
          <Btn variant={isFollowing ? "soft" : "default"}
            onClick={() => actions.toggleFollowUser(author.id, isFollowing)}>
            {isFollowing ? "Following" : "Follow Developer"}
          </Btn>
        ) : null}
        <Btn variant="ghost" onClick={() => set({ drawer: null })}>Close</Btn>
      </div>
      <p className="mt-3 text-xs text-muted">
        Community reputation is shown on the author&apos;s own profile card; it is
        separate from verified skill evidence and portfolio.
      </p>
    </DrawerShell>
  );
}
