"use client";
import { Badge, DrawerShell, statusTone } from "../components/ops-ui";
import type { AuditEntry } from "../types/audit.types";
import { sanitizeAuditDisplay } from "../utils/sanitizeAuditDisplay";

export function AuditEventDrawer({ entry, onClose }: { entry: AuditEntry; onClose: () => void }) {
  const e = sanitizeAuditDisplay(entry);
  return (
    <DrawerShell title={e.action} desc={`${e.id} · append-only record`} onClose={onClose}>
      <div className="space-y-4 text-sm">
        <Badge tone={statusTone(e.outcome)}>{e.outcome}</Badge>
        <div className="space-y-2">
          <p className="flex justify-between gap-3"><span className="text-muted">Actor</span><strong className="text-right text-ink">{e.actor} ({e.actorRole})</strong></p>
          <p className="flex justify-between gap-3"><span className="text-muted">When</span><strong className="text-ink">{e.at}</strong></p>
          <p className="flex justify-between gap-3"><span className="text-muted">Target</span><strong className="text-right text-ink">{e.target}</strong></p>
          <p className="flex justify-between"><span className="text-muted">Source IP</span><strong className="text-ink">{e.ip}</strong></p>
        </div>
        <div>
          <h4 className="mb-1.5 font-display font-bold text-ink">Detail (sanitized)</h4>
          <p className="rounded-[10px] bg-surface-subtle px-3 py-2 text-ink">{e.detail}</p>
          <p className="mt-2 text-xs text-muted">Emails, tokens and long identifiers are masked in display. Audit history is append-only and cannot be edited.</p>
        </div>
      </div>
    </DrawerShell>
  );
}
