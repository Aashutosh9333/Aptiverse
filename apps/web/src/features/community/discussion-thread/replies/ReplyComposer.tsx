"use client";
import { ContributionEditor } from "../editor/ContributionEditor";
import { replySchema } from "../../validation/reply.schema";
import { useThreadActions } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
export function ReplyComposer({ answerId, parentReplyId }: { answerId: string; parentReplyId: string | null }) {
  const set = useCommunityStore((s) => s.set);
  const actions = useThreadActions();
  return (
    <div className="mt-3">
      <ContributionEditor draftKey={`reply-${answerId}-${parentReplyId ?? "root"}`}
        placeholder="Write a constructive reply…" submitLabel="Post Reply"
        validate={(b) => replySchema.safeParse({ body: b }).error?.issues[0]?.message}
        onCancel={() => set({ replyingTo: null })}
        onSubmit={async (body) => {
          const res = await actions.createPost({
            body, parentPostId: parentReplyId ?? answerId, kind: "reply",
          });
          if (res !== null) {
            set({
              replyingTo: null,
              expandedReplies: { ...useCommunityStore.getState().expandedReplies, [answerId]: true },
            });
            useCommunityStore.getState().notify("Reply posted.");
          }
          return res !== null;
        }} />
    </div>
  );
}
