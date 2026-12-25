"use client";
import { Dialog } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";
/** Final confirmation surface used by the decision drawer flow for high-impact actions. */
export function ConfirmDecisionDialog() {
  const dialog = useModerationStore((s) => s.dialog);
  const close = useModerationStore((s) => s.closeOverlays);
  const openDialog = useModerationStore((s) => s.openDialog);
  if (dialog !== "restriction") return null;
  return (
    <Dialog title="Temporary Restriction" onClose={close}>
      <p className="mb-3 text-sm text-muted">Restrict selected capabilities while the investigation continues. This is enforcement and is recorded in the audit history.</p>
      <RestrictionFormSlot />
      <button className="mt-2 text-xs text-muted hover:underline" onClick={() => openDialog("decision")}>Record a full decision instead</button>
    </Dialog>
  );
}
import { TemporaryRestrictionForm } from "../enforcement/TemporaryRestrictionForm";
function RestrictionFormSlot() {
  const close = useModerationStore((s) => s.closeOverlays);
  return <TemporaryRestrictionForm onDone={close} />;
}
