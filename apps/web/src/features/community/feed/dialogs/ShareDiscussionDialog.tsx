"use client";
import { useState } from "react";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import { Btn, DialogShell, inputCls } from "../components/feed-ui";
export function ShareDiscussionDialog() {
  const { activeDiscussion: d, set, notify } = useFeedStore();
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" && d ? `${window.location.origin}/community/${d.slug}` : `/community/${d?.slug ?? ""}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); notify("Link copied to clipboard."); }
    catch { notify("Copy failed — select the link and copy manually."); }
  };
  return (
    <DialogShell title="Share Discussion" onClose={() => set({ dialog: null })}>
      <p className="text-sm text-muted">{d?.title}</p>
      <div className="mt-3 flex gap-2">
        <input readOnly value={url} aria-label="Discussion link" className={inputCls} onFocus={(e) => e.target.select()} />
        <Btn variant="primary" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</Btn>
      </div>
      <p className="mt-3 text-xs text-muted">Anyone with the link can read this discussion. Sharing never exposes your saved list or account details.</p>
    </DialogShell>
  );
}
