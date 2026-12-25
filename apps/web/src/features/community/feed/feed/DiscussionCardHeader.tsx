"use client";
import { useDiscussionActions } from "../hooks/useDiscussionActions";
import type { Discussion } from "../types/discussion.types";
import { formatDiscussionTime } from "../utils/formatDiscussionTime";
import { Avatar } from "../components/feed-ui";
import { DiscussionStatusBadge } from "./DiscussionStatusBadge";
import { DiscussionTypeBadge } from "./DiscussionTypeBadge";
export function DiscussionCardHeader({ d }: { d: Discussion }) {
  const author = d.author;
  const { openAuthor } = useDiscussionActions();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button onClick={() => openAuthor(d)} className="flex items-center gap-3 text-left">
        <Avatar initials={author.initials} />
        <span>
          <span className="font-semibold text-ink">{author.name}</span>{" "}
          <span className="text-sm text-muted">{author.role} · {formatDiscussionTime(d.createdMinutesAgo)}</span>
        </span>
      </button>
      <span className="ml-auto flex gap-2"><DiscussionTypeBadge type={d.type} /><DiscussionStatusBadge d={d} /></span>
    </div>
  );
}
