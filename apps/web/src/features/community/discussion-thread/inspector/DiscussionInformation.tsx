"use client";
import type { ReactNode } from "react";
import { Card } from "../../shared/components/community-ui";
import { QuestionStatusBadge } from "../../shared/components/QuestionStatusBadge";
import { DiscussionTypeBadge } from "../../shared/components/DiscussionTypeBadge";
import { FollowButton } from "../../shared/components/FollowButton";
import { useThreadData } from "../../hooks/useCommunity";
import { useDiscussionSubscription } from "../../hooks/useDiscussionSubscription";
import { countReplies } from "../../utils/flattenReplyTree";
import { formatCount } from "../../shared/utils/format";
export function DiscussionInformation() {
  const { discussion: d, answers } = useThreadData();
  const { following, toggle } = useDiscussionSubscription();
  if (!d) return null;
  const nested = answers.reduce((n, a) => n + countReplies(a.replies), 0);
  const rows: [string, ReactNode][] = [
    ["Type", <DiscussionTypeBadge key="t" mode={d.mode} />],
    ["Status", <QuestionStatusBadge key="s" status={d.acceptedPostId ? "solved" : d.status} />],
    ["Community", d.community], ["Created", d.createdLabel], ["Last active", d.activeAgo],
    ["Views", formatCount(d.views)], ["Score", String(d.upvotes)],
    ["Answers", String(answers.length)], ["Nested replies", String(nested)],
  ];
  return (
    <Card>
      <h3 className="mb-3 font-display text-base font-bold text-ink">Discussion Information</h3>
      <dl className="space-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3">
            <dt className="text-muted">{k}</dt><dd className="font-medium text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
        <span className="text-sm text-muted">{following ? "Following" : "Not Following"}</span>
        <FollowButton following={following} onToggle={toggle} />
      </div>
    </Card>
  );
}
