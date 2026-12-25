import { Badge } from "../components/moderation-ui";
import { EvidenceMetadata } from "./EvidenceMetadata";
import type { ModerationEvidence } from "../types/evidence.types";
export function EvidenceViewer({ evidence }: { evidence: ModerationEvidence }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-surface-subtle p-4">
        <p className="font-display text-base font-bold text-ink">{evidence.title}</p>
        <p className="mt-1 text-sm text-muted">{evidence.description}</p>
        <p className="mt-2 text-xs text-muted">Preview is restricted to authorized Trust &amp; Safety staff. Original files are served through authorized, expiring links in production.</p>
      </div>
      <EvidenceMetadata evidence={evidence} />
      {evidence.finding ? (
        <div className="rounded-xl border border-border p-3 text-sm">
          <Badge tone="success">Review finding</Badge>
          <p className="mt-1.5 text-ink">{evidence.finding}</p>
        </div>
      ) : null}
    </div>
  );
}
