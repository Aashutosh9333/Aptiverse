"use client";
import { useThreadActions } from "../../hooks/useCommunity";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import { Btn, DialogShell } from "../components/feed-ui";
export function DeleteDiscussionDialog() {
  const { activeDiscussion: d, set, notify } = useFeedStore();
  const actions = useThreadActions();
  return (
    <DialogShell title="Delete Discussion?" onClose={() => set({ dialog: null })}>
      <p className="text-sm text-muted">“{d?.title}” and its {d?.replies ?? 0} replies will be removed. This cannot be undone.</p>
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={() => set({ dialog: null })}>Keep it</Btn>
        <button disabled={!d} onClick={async () => {
          if (!d) return;
          const res = await actions.deleteThread(d.id);
          if (res !== null) { set({ dialog: null }); notify("Discussion deleted."); }
        }} className="rounded-[10px] bg-error px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">Delete</button>
      </div>
    </DialogShell>
  );
}
