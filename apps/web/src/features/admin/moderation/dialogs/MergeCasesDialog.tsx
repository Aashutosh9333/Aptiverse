"use client";
import { Dialog, Btn } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";

/** No destructive merge: duplicate reports are linked into the surviving case. */
export function MergeCasesDialog() {
  const dialog = useModerationStore((s) => s.dialog);
  const close = useModerationStore((s) => s.closeOverlays);
  const openDrawer = useModerationStore((s) => s.openDrawer);
  if (dialog !== "merge") return null;
  return (
    <Dialog title="Duplicate Case" onClose={close}>
      <div className="space-y-3">
        <p className="text-sm text-muted">
          Cases are never destructively merged — history must stay intact. Link the
          duplicate report into the surviving case from Related Cases, then resolve
          this case as a duplicate with the reason recorded.
        </p>
        <div className="flex gap-2">
          <Btn variant="primary" onClick={() => { close(); openDrawer("related"); }}>Search Related Cases</Btn>
          <Btn onClick={close}>Cancel</Btn>
        </div>
      </div>
    </Dialog>
  );
}
