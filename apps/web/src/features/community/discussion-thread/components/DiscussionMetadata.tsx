"use client";
import Link from "next/link";
import { DiscussionTypeBadge } from "../../shared/components/DiscussionTypeBadge";
import { QuestionStatusBadge } from "../../shared/components/QuestionStatusBadge";
import { TopicChip } from "../../shared/components/TopicChip";
import { useThreadData } from "../../hooks/useCommunity";
import { formatCount } from "../../shared/utils/format";
import { useFeedStore } from "../../feed/store/discussion-feed-ui.store";
export function DiscussionMetadata() {
  const { discussion: d, answers } = useThreadData();
  const setFeed = useFeedStore((s) => s.set);
  if (!d) return null;
  const status = d.locked ? "locked" : d.acceptedPostId ? "solved" : d.status;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-surface-subtle px-2.5 py-1 font-mono text-xs text-muted">{d.code}</span>
        <span className="text-sm font-medium text-muted">{d.community}</span>
        <DiscussionTypeBadge mode={d.mode} />
        <QuestionStatusBadge status={status} />
        {d.pinned ? <span className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium text-primary-strong">Pinned</span> : null}
        {d.rawStatus === "draft" ? <span className="rounded-full bg-warning-soft px-2.5 py-1 text-xs font-medium text-warning-strong">Draft — only you can see this</span> : null}
        {d.rawStatus === "archived" ? <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">Archived</span> : null}
      </div>
      <h1 className="mt-3 font-display text-2xl font-bold leading-tight text-ink sm:text-3xl">{d.title}</h1>
      <p className="mt-2 text-sm text-muted">Asked {d.askedAgo} · Last active {d.activeAgo} · {formatCount(d.views)} views · {answers.length} answers and replies combined</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {d.tags.map((t, i) => (
          <Link key={`${t}-${i}`} href="/community" aria-label={`Browse tag ${t}`}
            onClick={() => setFeed({ tagFilter: d.tagSlugs[i] ?? t })}>
            <TopicChip label={t} />
          </Link>
        ))}
      </div>
    </div>
  );
}
