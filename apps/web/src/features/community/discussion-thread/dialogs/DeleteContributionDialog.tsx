"use client";
import { useState } from "react";
import { Btn, DialogShell } from "../../shared/components/community-ui";
import { useThreadActions } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
export function DeleteContributionDialog() {
  const dialog = useCommunityStore((s) => s.dialog);
  const activeAnswerId = useCommunityStore((s) => s.activeAnswerId);
  const set = useCommunityStore((s) => s.set);
  const actions = useThreadActions();
  const [pending, setPending] = useState(false);
  if (dialog !== "delete" || !activeAnswerId) return null;
  return (
    <DialogShell title="Delete this contribution?" onClose={() => set({ dialog: null })}>
      <p className="text-sm text-muted">This removes your post. Replies under it stay visible as removed-content placeholders where needed.</p>
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={() => set({ dialog: null })}>Cancel</Btn>
        <Btn variant="danger" disabled={pending} onClick={async () => {
          setPending(true);
          try {
            const res = await actions.deletePost(activeAnswerId);
            if (res !== null) {
              set({ dialog: null, activeAnswerId: null });
              useCommunityStore.getState().notify("Post deleted.");
            }
          } catch { /* surfaced by mutation handler */ } finally { setPending(false); }
        }}>{pending ? "Deleting…" : "Delete"}</Btn>
      </div>
    </DialogShell>
  );
}
