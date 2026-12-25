import type { ModerationEvidence } from "../types/evidence.types";
export function EvidenceMetadata({ evidence }: { evidence: ModerationEvidence }) {
  const rows = [
    ["Evidence ID", evidence.id], ["Type", evidence.type], ["Source", evidence.source],
    ["Captured", evidence.capturedAt], ["Content hash", evidence.hash], ["Review status", evidence.reviewStatus],
  ];
  return (
    <dl className="space-y-1.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="font-medium text-ink">{v}</dd></div>
      ))}
    </dl>
  );
}
