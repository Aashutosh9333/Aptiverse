"use client";
import { Drawer } from "../components/moderation-ui";
import { EvidenceViewer } from "./EvidenceViewer";
import { EvidenceReviewForm } from "./EvidenceReviewForm";
import { useModerationStore } from "../store/moderation-ui.store";
export function EvidenceDetailsDrawer() {
  const drawer = useModerationStore((s) => s.drawer);
  const selectedId = useModerationStore((s) => s.selectedEvidenceId);
  const evidence = useModerationStore((s) => s.evidence);
  const close = useModerationStore((s) => s.closeOverlays);
  const item = evidence.find((e) => e.id === selectedId);
  if (drawer !== "evidence" || !item) return null;
  return (
    <Drawer title={`Evidence ${item.id}`} onClose={close}>
      <div className="space-y-4">
        <EvidenceViewer evidence={item} />
        <EvidenceReviewForm evidenceId={item.id} />
      </div>
    </Drawer>
  );
}
