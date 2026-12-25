"use client";
import { useState } from "react";
import { BookmarkButton } from "../../shared/components/BookmarkButton";
import { FollowButton } from "../../shared/components/FollowButton";
import { useContributionVote } from "../../hooks/useContributionVote";
import { useDiscussionSubscription, type SubscriptionLevel } from "../../hooks/useDiscussionSubscription";
import { useThreadData } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
import { DiscussionModerationMenu } from "../../moderation/DiscussionModerationMenu";

const LEVELS: { id: SubscriptionLevel; label: string }[] = [
  { id: "all", label: "All activity" },
  { id: "answers", label: "Answers only" },
  { id: "mentions", label: "Mentions only" },
];

export function FollowPreferencesPopover() {
  const { following, level, toggle, setLevel } = useDiscussionSubscription();
  const [open, setOpen] = useState(false);
  return (
    <span className="relative">
      <FollowButton following={following} onToggle={() => { toggle(); if (!following) setOpen(true); }} />
      {open && following ? (
        <span className="absolute right-0 z-30 mt-1 block w-64 rounded-xl border border-border bg-surface p-3 shadow-lg">
          <span className="mb-2 block text-sm font-semibold text-ink">Notification level</span>
          {LEVELS.map((l) => (
            <label key={l.id} className="flex items-center justify-between py-1.5 text-sm text-ink">
              {l.label}
              <input type="radio" name="subscription-level" checked={level === l.id}
                onChange={() => setLevel(l.id)} className="h-4 w-4 accent-primary" />
            </label>
          ))}
          <button className="mt-2 text-sm font-medium text-primary hover:underline" onClick={() => setOpen(false)}>Done</button>
        </span>
      ) : null}
    </span>
  );
}

export function DiscussionActions() {
  const { discussion: d } = useThreadData();
  const set = useCommunityStore((s) => s.set);
  const { bookmarked, bookmark } = useContributionVote(
    d?.id ?? "", "thread", d ? { myVote: d.myVote, bookmarked: d.bookmarked } : undefined);
  if (!d) return null;
  return (
    <div className="flex items-center gap-1.5">
      <FollowPreferencesPopover />
      <BookmarkButton active={bookmarked} onToggle={bookmark} withLabel />
      <button className="rounded-[10px] border border-border bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
        onClick={() => set({ dialog: "share", shareAnchor: "" })}>Share</button>
      <DiscussionModerationMenu />
    </div>
  );
}
