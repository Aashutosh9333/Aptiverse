"use client";
import Link from "next/link";
import { Btn, Card } from "../../shared/components/community-ui";
import { DeveloperAvatar } from "../../shared/components/DeveloperAvatar";
import { CommunityReputationNote } from "../../shared/components/SignInPrompt";
import { useCommunityActions, useMe, useMyFollowing, useThreadData } from "../../hooks/useCommunity";
export function AboutAuthorCard() {
  const { discussion } = useThreadData();
  const { user } = useMe();
  const { following } = useMyFollowing();
  const actions = useCommunityActions();
  if (!discussion) return null;
  const author = discussion.author;
  const isFollowing = following.userIds.includes(author.id);
  const isSelf = user?.id === author.id;
  return (
    <Card>
      <h3 className="mb-3 font-display text-base font-bold text-ink">About the Author</h3>
      <div className="flex items-center gap-3">
        <DeveloperAvatar author={author} size="lg" />
        <div><p className="font-semibold text-ink">{author.name}</p><p className="text-sm text-muted">{author.role}</p></div>
      </div>
      <div className="mt-3 border-t border-border pt-3">
        <CommunityReputationNote value={author.communityReputation} />
      </div>
      <div className="mt-3 flex gap-2">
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
      </div>
    </Card>
  );
}
