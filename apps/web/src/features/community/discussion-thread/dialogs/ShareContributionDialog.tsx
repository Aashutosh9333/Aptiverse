"use client";
import { useState } from "react";
import { Btn, DialogShell, inputCls } from "../../shared/components/community-ui";
import { useThreadData } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
import { createContributionAnchor } from "../../utils/createContributionAnchor";
export function ShareContributionDialog() {
  const dialog = useCommunityStore((s) => s.dialog);
  const shareAnchor = useCommunityStore((s) => s.shareAnchor);
  const set = useCommunityStore((s) => s.set);
  const { discussion } = useThreadData();
  const [copied, setCopied] = useState(false);
  if (dialog !== "share" || !discussion) return null;
  const path = createContributionAnchor(discussion.slug, shareAnchor || undefined);
  const link = typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
  return (
    <DialogShell title="Share" onClose={() => set({ dialog: null })}>
      <p className="mb-3 text-sm text-muted">Stable contribution anchor link{shareAnchor ? ` to #${shareAnchor}` : ""}:</p>
      <div className="flex gap-2">
        <input readOnly value={link} className={inputCls} aria-label="Share link" onFocus={(e) => e.target.select()} />
        <Btn variant="primary" onClick={async () => {
          try { await navigator.clipboard.writeText(link); setCopied(true); }
          catch { useCommunityStore.getState().notify("Copy failed — select the link and copy manually."); }
        }}>{copied ? "Copied" : "Copy"}</Btn>
      </div>
      <p className="mt-3 text-xs text-muted">Anyone with the link can read this published discussion.</p>
    </DialogShell>
  );
}
