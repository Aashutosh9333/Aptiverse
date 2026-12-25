"use client";
import Link from "next/link";
import { useDiscussionActions } from "../hooks/useDiscussionActions";
import type { Discussion } from "../types/discussion.types";
import { formatCount } from "../utils/formatDiscussionTime";
import { SaveDiscussionButton } from "./SaveDiscussionButton";
import { ShareDiscussionButton } from "./ShareDiscussionButton";
import { UpvoteButton } from "./UpvoteButton";
export function DiscussionActions({ d }: { d: Discussion }) {
  const { openReport, openDelete } = useDiscussionActions();
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-3 text-sm text-muted">
      <UpvoteButton d={d} />
      <Link href={`/community/${d.slug}`} className="hover:text-primary">💬 {d.replies} replies</Link>
      <span>👁 {formatCount(d.views)} views</span>
      <span className="ml-auto flex items-center gap-1">
        <SaveDiscussionButton d={d} /><ShareDiscussionButton d={d} />
        <button onClick={() => openReport(d)} className="rounded-lg px-2 py-1.5 hover:bg-surface-subtle">Report</button>
        {d.mine ? <button onClick={() => openDelete(d)} className="rounded-lg px-2 py-1.5 text-error-strong hover:bg-error-soft">Delete</button> : null}
      </span>
    </div>
  );
}
