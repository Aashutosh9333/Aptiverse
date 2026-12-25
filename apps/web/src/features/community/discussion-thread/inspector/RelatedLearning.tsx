"use client";
import Link from "next/link";
import { Card } from "../../shared/components/community-ui";
import { useCommunityActions, useMyFollowing, useThreadData } from "../../hooks/useCommunity";
/** Category and topic context for this thread, with real tag following. */
export function RelatedLearning() {
  const { discussion } = useThreadData();
  const { following } = useMyFollowing();
  const actions = useCommunityActions();
  if (!discussion) return null;
  return (
    <Card>
      <h3 className="mb-1 font-display text-base font-bold text-ink">In {discussion.community}</h3>
      <p className="mb-3 text-sm text-muted">Follow its topics to shape your Following feed.</p>
      <ul className="space-y-2.5">
        {discussion.tags.map((tag, i) => {
          const slug = discussion.tagSlugs[i] ?? tag;
          const isFollowing = following.tagSlugs.includes(slug);
          return (
            <li key={slug} className="flex items-center justify-between gap-2 text-sm">
              <span className="font-medium text-ink">#{slug}</span>
              <button onClick={() => actions.toggleFollowTag(slug, isFollowing)} aria-pressed={isFollowing}
                className={`rounded-full px-3 py-1 text-xs font-medium ${isFollowing ? "bg-pill text-primary-strong" : "bg-surface-subtle text-muted hover:bg-pill"}`}>
                {isFollowing ? "Following" : "Follow"}
              </button>
            </li>
          );
        })}
        {discussion.tags.length === 0 ? <li className="text-sm text-muted">No tags on this discussion.</li> : null}
      </ul>
      <Link href="/community" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
        Browse the community feed
      </Link>
    </Card>
  );
}
