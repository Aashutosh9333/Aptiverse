"use client";
import { Dialog } from "../components/moderation-ui";
import { InformationRequestForm } from "../communications/InformationRequestForm";
import { useModerationStore } from "../store/moderation-ui.store";
export function RequestInformationDialog() {
  const dialog = useModerationStore((s) => s.dialog);
  const close = useModerationStore((s) => s.closeOverlays);
  if (dialog !== "info") return null;
  return (
    <Dialog title="Request Information" onClose={close}>
      <InformationRequestForm onDone={close} />
    </Dialog>
  );
}
