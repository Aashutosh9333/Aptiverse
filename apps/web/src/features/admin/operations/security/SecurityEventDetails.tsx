"use client";
import { useState } from "react";
import { Badge, Btn, DrawerShell, statusTone } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import type { SecurityEvent } from "../types/audit.types";
import { SessionRevocationDialog } from "./SessionRevocationDialog";

export function SecurityEventDetails({ event, onClose }: { event: SecurityEvent; onClose: () => void }) {
  const events = useOperationsStore((s) => s.securityEvents);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const live = events.find((e) => e.id === event.id) ?? event;
  return (
    <DrawerShell title={live.type} desc={`${live.id} · ${live.at}`} onClose={onClose}>
      <div className="space-y-5 text-sm">
        <div className="flex gap-2">
          <Badge tone={statusTone(live.severity)}>{live.severity}</Badge>
          <Badge tone={statusTone(live.status)}>{live.status}</Badge>
        </div>
        <div className="space-y-2">
          <p className="flex justify-between gap-3"><span className="text-muted">Subject</span><strong className="text-right text-ink">{live.subject}</strong></p>
          <p className="flex justify-between"><span className="text-muted">Source IP</span><strong className="text-ink">{live.ip}</strong></p>
        </div>
        <p className="rounded-[10px] bg-surface-subtle px-3 py-2 text-ink">{live.detail}</p>
        <p className="text-xs text-muted">
          Security events are recorded activity (B08), not incidents. Declare an
          incident from Incident Management if this needs investigation.
        </p>
        <div className="flex flex-wrap gap-2">
          <Btn variant="danger" disabled={!live.userId} onClick={() => setRevokeOpen(true)}>Revoke sessions…</Btn>
        </div>
      </div>
      {revokeOpen ? <SessionRevocationDialog event={live} onClose={() => setRevokeOpen(false)} /> : null}
    </DrawerShell>
  );
}
