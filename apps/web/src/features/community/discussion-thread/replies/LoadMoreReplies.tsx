"use client";
import { Btn } from "../../shared/components/community-ui";
export function LoadMoreReplies({ remaining, onLoad }: { remaining: number; onLoad: () => void }) {
  if (remaining <= 0) return null;
  return <Btn variant="ghost" onClick={onLoad}>Load more replies ({remaining} remaining)</Btn>;
}
