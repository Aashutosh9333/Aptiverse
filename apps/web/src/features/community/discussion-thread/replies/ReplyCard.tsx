"use client";
import { DeveloperAvatar } from "../../shared/components/DeveloperAvatar";
import { RichContentRenderer } from "../../shared/components/RichContentRenderer";
import { ContributionEditor } from "../editor/ContributionEditor";
import { replySchema } from "../../validation/reply.schema";
import { useCommunityStore } from "../../store/community-ui.store";
import { useThreadActions } from "../../hooks/useCommunity";
import { RemovedContentState } from "../states/RemovedContentState";
import { ReplyActions } from "./ReplyActions";
import { ReplyComposer } from "./ReplyComposer";
import { ReplyConnector } from "./ReplyConnector";
import type { Reply } from "../../types/reply.types";

export function ReplyCard({ answerId, reply, depth, canReply, questionAuthorId }: {
  answerId: string; reply: Reply; depth: number; canReply: boolean; questionAuthorId: string;
}) {
  const replyingTo = useCommunityStore((s) => s.replyingTo);
  const editingReplyId = useCommunityStore((s) => s.editingReplyId);
  const set = useCommunityStore((s) => s.set);
  const actions = useThreadActions();
  const key = `${answerId}:${reply.id}`;
  if (reply.removed) return (
    <div className="space-y-2">
      <RemovedContentState label="This reply was removed by moderation." />
      {reply.children.length ? (
        <div className="ml-6 space-y-2 border-l border-border pl-4">
          {reply.children.map((child) => (
            <ReplyCard key={child.id} answerId={answerId} reply={child} depth={depth + 1} canReply={canReply} questionAuthorId={questionAuthorId} />
          ))}
        </div>
      ) : null}
    </div>
  );
  return (
    <div id={reply.id} className="relative">
      {depth > 0 ? <ReplyConnector /> : null}
      <div className="rounded-xl border border-border bg-surface p-3.5">
        <div className="flex items-center gap-2.5">
          <DeveloperAvatar author={reply.author} size="sm" />
          <span className="text-sm font-semibold text-ink">{reply.author.name}</span>
          {reply.author.id === questionAuthorId ? <span className="rounded-full bg-pill px-2 py-0.5 text-xs font-medium text-primary-strong">Question Author</span> : null}
          <span className="text-xs text-muted">{reply.ago}{reply.edited ? " · edited" : ""}</span>
        </div>
        {editingReplyId === key ? (
          <div className="mt-2">
            <ContributionEditor draftKey={`edit-${reply.id}`} initial={reply.body} placeholder="Edit reply…" submitLabel="Save Reply"
              validate={(b) => replySchema.safeParse({ body: b }).error?.issues[0]?.message}
              onCancel={() => set({ editingReplyId: null })}
              onSubmit={async (body) => {
                const res = await actions.updatePost(reply.id, body);
                if (res !== null) set({ editingReplyId: null });
                return res !== null;
              }} />
          </div>
        ) : <RichContentRenderer paragraphs={[reply.body]} className="mt-2 text-sm" />}
        <ReplyActions answerId={answerId} reply={reply} canReply={canReply} />
        {replyingTo === key ? <ReplyComposer answerId={answerId} parentReplyId={reply.id} /> : null}
      </div>
      {reply.children.length ? (
        <div className="ml-6 mt-2 space-y-2 border-l border-border pl-4">
          {reply.children.map((child) => (
            <ReplyCard key={child.id} answerId={answerId} reply={child} depth={depth + 1} canReply={canReply} questionAuthorId={questionAuthorId} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
