"use client";
import { Drawer } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";

/** Server-captured evidence snapshots with integrity hashes. */
export function SnapshotComparison() {
  const drawer = useModerationStore((s) => s.drawer);
  const close = useModerationStore((s) => s.closeOverlays);
  const evidence = useModerationStore((s) => s.evidence);
  if (drawer !== "snapshot") return null;
  return (
    <Drawer title="Evidence Snapshots" onClose={close} wide>
      {evidence.length === 0 ? (
        <p className="text-sm text-muted">
          No snapshot captured yet. Add evidence from the Evidence tab — the server
          captures a redacted snapshot with a SHA-256 integrity hash.
        </p>
      ) : (
        <ul className="space-y-3">
          {evidence.map((e) => (
            <li key={e.id} className="rounded-xl border border-border p-3.5 text-sm">
              <p className="font-semibold text-ink">{e.title}</p>
              <p className="mt-0.5 text-muted">{e.type} · {e.source} · captured {e.capturedAt}</p>
              {e.description ? <p className="mt-1 text-ink">{e.description}</p> : null}
              <p className="mt-1 break-all font-mono text-xs text-muted">sha256:{e.hash}</p>
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
