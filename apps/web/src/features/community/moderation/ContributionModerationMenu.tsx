"use client";
import { useState } from "react";
import { Flag, MoreHorizontal, RotateCcw, Trash2 } from "lucide-react";
import { useCommunityStore } from "../store/community-ui.store";
export function ContributionModerationMenu({ postId, targetLabel, removed }: {
  postId: string; targetLabel: string; removed?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const set = useCommunityStore((s) => s.set);
  const item = "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-ink hover:bg-surface-subtle";
  return (
    <span className="relative">
      <button onClick={() => setOpen(!open)} aria-label={`Moderation actions for ${targetLabel}`} aria-expanded={open}
        className="rounded-md p-1.5 text-muted hover:bg-surface-subtle"><MoreHorizontal size={16} /></button>
      {open ? (
        <span className="absolute right-0 z-30 mt-1 block w-56 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
          <span className="block px-2.5 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted">Moderator</span>
          {removed ? (
            <button className={item} onClick={() => {
              set({ dialog: "moderate", moderationRequest: { kind: "post", id: postId, action: "restore", label: targetLabel } });
              setOpen(false);
            }}><RotateCcw size={15} aria-hidden />Restore post</button>
          ) : (
            <button className={`${item} text-error-strong`} onClick={() => {
              set({ dialog: "moderate", moderationRequest: { kind: "post", id: postId, action: "remove", label: targetLabel } });
              setOpen(false);
            }}><Trash2 size={15} aria-hidden />Remove post</button>
          )}
          <button className={item} onClick={() => {
            set({ dialog: "report", reportTarget: { kind: "post", id: postId, label: targetLabel } });
            setOpen(false);
          }}><Flag size={15} aria-hidden />Report contribution</button>
        </span>
      ) : null}
    </span>
  );
}
