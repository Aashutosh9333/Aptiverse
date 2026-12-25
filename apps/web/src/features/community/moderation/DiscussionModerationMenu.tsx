"use client";
import { useState } from "react";
import {
  Archive, History, Lock, MoreHorizontal, Pencil, Pin, RotateCcw,
  ShieldAlert, Trash2, Upload,
} from "lucide-react";
import { useThreadActions, useThreadData } from "../hooks/useCommunity";
import { useCommunityStore } from "../store/community-ui.store";
import type { ModerationAction } from "../services/community.api";

export function DiscussionModerationMenu() {
  const [open, setOpen] = useState(false);
  const set = useCommunityStore((s) => s.set);
  const { discussion: d } = useThreadData();
  const actions = useThreadActions();
  if (!d) return null;
  const perms = d.permissions;
  const item = "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-ink hover:bg-surface-subtle";
  const moderate = (action: ModerationAction, label: string) => {
    set({ dialog: "moderate", moderationRequest: { kind: "thread", id: d.id, action, label } });
    setOpen(false);
  };
  const hasAny = perms.canEdit || perms.canDelete || perms.canModerate;
  return (
    <span className="relative">
      <button onClick={() => setOpen(!open)} aria-label="Discussion actions" aria-expanded={open}
        className="rounded-[10px] border border-border bg-surface p-2 text-muted hover:bg-surface-subtle"><MoreHorizontal size={17} /></button>
      {open ? (
        <span className="absolute right-0 z-30 mt-1 block w-64 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
          {perms.canEdit ? (
            <button className={item} onClick={() => { set({ drawer: "edit-discussion" }); setOpen(false); }}>
              <Pencil size={15} aria-hidden />Edit discussion
            </button>
          ) : null}
          <button className={item} onClick={() => { set({ drawer: "revisions" }); setOpen(false); }}>
            <History size={15} aria-hidden />Revision history
          </button>
          {perms.canEdit && d.rawStatus === "draft" ? (
            <button className={item} onClick={() => { void actions.publishThread(); setOpen(false); }}>
              <Upload size={15} aria-hidden />Publish draft
            </button>
          ) : null}
          {perms.canEdit && d.rawStatus !== "archived" && d.rawStatus !== "draft" ? (
            <button className={item} onClick={() => { void actions.archiveThread(); setOpen(false); }}>
              <Archive size={15} aria-hidden />Archive discussion
            </button>
          ) : null}
          {perms.canDelete ? (
            <button className={`${item} text-error-strong`}
              onClick={() => { set({ dialog: "delete-thread" }); setOpen(false); }}>
              <Trash2 size={15} aria-hidden />Delete discussion
            </button>
          ) : null}
          {perms.canModerate ? <>
            <span className="block px-2.5 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted">Moderator</span>
            <button className={item} onClick={() => moderate(d.pinned ? "unpin" : "pin", d.pinned ? "Unpin discussion" : "Pin discussion")}>
              <Pin size={15} aria-hidden />{d.pinned ? "Unpin discussion" : "Pin discussion"}
            </button>
            <button className={item} onClick={() => { set({ dialog: "lock" }); setOpen(false); }}>
              <Lock size={15} aria-hidden />{d.locked ? "Unlock discussion" : "Lock discussion"}
            </button>
            <button className={item} onClick={() => moderate("restrict", "Restrict discussion")}>
              <ShieldAlert size={15} aria-hidden />Restrict discussion
            </button>
            {d.removed ? (
              <button className={item} onClick={() => moderate("restore", "Restore discussion")}>
                <RotateCcw size={15} aria-hidden />Restore discussion
              </button>
            ) : (
              <button className={`${item} text-error-strong`} onClick={() => moderate("remove", "Remove discussion")}>
                <Trash2 size={15} aria-hidden />Remove discussion
              </button>
            )}
          </> : null}
          {!hasAny ? (
            <span className="block px-2.5 py-2 text-sm text-muted">No actions available for your account.</span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
