"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { btnPrimary, Dialog } from "../components/interview-ui";

export function RecordingPrivacyDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const privacy = useInterviewStore((s) => s.privacy);
  if (!open) return null;
  return (
    <Dialog title="Recording privacy" onClose={onClose}>
      <ul className="space-y-2 text-sm text-ink">
        <li>Recording: <strong>{privacy.recording ? "On (with your consent)" : "Off"}</strong></li>
        <li>Transcript saved: <strong>{privacy.transcript ? "Yes" : "No"}</strong></li>
        <li>Shared with mentor: <strong>{privacy.shareWithMentor ? "Yes" : "No"}</strong></li>
        <li>Retention: <strong>{privacy.retentionDays} days</strong></li>
      </ul>
      <p className="mt-3 text-xs text-muted">Voice recording is unavailable, so nothing is recorded or uploaded. Production recording requires explicit consent and deletion controls.</p>
      <div className="mt-5 text-right"><button className={btnPrimary} onClick={onClose}>Understood</button></div>
    </Dialog>
  );
}
