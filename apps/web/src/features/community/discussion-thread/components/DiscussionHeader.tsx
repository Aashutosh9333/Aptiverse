"use client";
import { DiscussionActions } from "./DiscussionActions";
import { DiscussionBackNavigation } from "./DiscussionBackNavigation";
import { DiscussionMetadata } from "./DiscussionMetadata";
export function DiscussionHeader() {
  return (
    <header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DiscussionBackNavigation />
        <DiscussionActions />
      </div>
      <div className="mt-4"><DiscussionMetadata /></div>
    </header>
  );
}
