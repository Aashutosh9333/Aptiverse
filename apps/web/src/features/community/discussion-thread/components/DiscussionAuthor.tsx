"use client";
import Link from "next/link";
import { Btn, Card } from "../../shared/components/community-ui";
import { DeveloperAvatar } from "../../shared/components/DeveloperAvatar";
import { useCommunityActions, useMe, useMyFollowing, useThreadData } from "../../hooks/useCommunity";
export function DiscussionAuthor() {
  const { discussion } = useThreadData();
  const { user } = useMe();
  const { following } = useMyFollowing();
  const actions = useCommunityActions();
  if (!discussion) return null;
  const author = discussion.author;
  const isFollowing = following.userIds.includes(author.id);
  const isSelf = user?.id === author.id;
  return (
    <Card className="flex flex-wrap items-center gap-3 p-4">
      <DeveloperAvatar author={author} />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{author.name} <span className="font-normal text-muted">{author.role}</span></p>
        <p className="text-xs text-muted">Discussion author</p>
      </div>
      <span className="ml-auto flex gap-2">
        {author.handle ? (
          <Link href={`/p/${author.handle}`} className="inline-flex items-center rounded-[10px] border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle">
            View Profile
          </Link>
        ) : null}
        {!isSelf ? (
          <Btn variant={isFollowing ? "soft" : "default"}
            onClick={() => actions.toggleFollowUser(author.id, isFollowing)}>
            {isFollowing ? "Following" : "Follow Developer"}
          </Btn>
        ) : null}
      </span>
    </Card>
  );
}
