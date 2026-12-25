"use client";
import { useState } from "react";
import { Badge, Btn, DrawerShell, Field, Select, Textarea } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { Incident } from "../types/systemHealth.types";

export function IncidentDetailsDrawer({ incident, onClose }: { incident: Incident; onClose: () => void }) {
  const incidents = useOperationsStore((s) => s.incidents);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<Incident["status"]>(incident.status);
  const live = incidents.find((i) => i.id === incident.id) ?? incident;
  return (
    <DrawerShell title={`${live.id} · ${live.title}`} desc={`${live.severity} · ${live.service} · started ${live.startedAt} · owner ${live.owner}`} onClose={onClose}>
      <div className="space-y-6">
        <Badge tone={live.status === "resolved" ? "success" : "warning"}>{live.status}</Badge>
        <section>
          <h4 className="mb-3 font-display font-bold text-ink">Timeline</h4>
          <ol className="space-y-3 border-l-2 border-border pl-4">
            {live.updates.map((u, i) => (
              <li key={i} className="text-sm">
                <p className="text-xs text-muted">{u.at} · {u.author}</p>
                <p className="text-ink">{u.note}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="space-y-3 border-t border-border pt-4">
          <h4 className="font-display font-bold text-ink">Post update</h4>
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value as Incident["status"])}>
              {["investigating", "identified", "monitoring", "resolved"].map((s) => <option key={s}>{s}</option>)}
            </Select>
          </Field>
          <Field label="Update note">
            <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What changed, impact, next step…" />
          </Field>
          <Btn variant="primary" disabled={note.trim().length < 5} onClick={async () => {
            const serverStatus = status === "identified" ? "contained"
              : status === "investigating" ? "open" : status;
            const ok = await runAdminAction(setToast, logAudit, () =>
              adminApi.updateIncident(live.id, sensitiveBody({
                status: serverStatus, note: note.trim(),
                reason: "Incident update from operations console.",
              })), `Incident updated (audited).`);
            if (ok) setNote("");
          }}>Post update</Btn>
        </section>
      </div>
    </DrawerShell>
  );
}
