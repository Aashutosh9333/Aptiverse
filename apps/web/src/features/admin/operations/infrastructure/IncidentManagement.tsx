"use client";
import { useState } from "react";
import { Badge, Btn, Card, Cell, DataTable, Field, Input, Row, SampleNote, Select, statusTone } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { Incident } from "../types/systemHealth.types";
import { IncidentDetailsDrawer } from "./IncidentDetailsDrawer";

/** State P30-M: incident management. */
export function IncidentManagement() {
  const incidents = useOperationsStore((s) => s.incidents);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const [selected, setSelected] = useState<Incident | null>(null);
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState<Incident["severity"]>("SEV-3");
  const [service, setService] = useState("Express API");
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Incident Management</h2>
        <p className="mt-1 text-sm text-muted">Declare, track and resolve operational incidents with a public timeline.</p>
      </div>
      <SampleNote />
      <Card title="Declare incident">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[240px] flex-1">
            <Field label="Title">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Elevated API error rate" />
            </Field>
          </div>
          <Field label="Severity">
            <Select value={severity} onChange={(e) => setSeverity(e.target.value as Incident["severity"])} className="w-auto">
              {["SEV-1", "SEV-2", "SEV-3", "SEV-4"].map((s) => <option key={s}>{s}</option>)}
            </Select>
          </Field>
          <Field label="Service">
            <Select value={service} onChange={(e) => setService(e.target.value)} className="w-auto">
              {["Web Application", "Express API", "PostgreSQL Database", "Authentication Service", "Background Jobs", "File Storage", "AI Gateway"].map((s) => <option key={s}>{s}</option>)}
            </Select>
          </Field>
          <Btn variant="primary" disabled={title.trim().length < 8} onClick={async () => {
            const ok = await runAdminAction(setToast, logAudit, () =>
              adminApi.createIncident(sensitiveBody({
                title: title.trim(), category: "operational", severity, service,
                summary: `Declared from operations console for ${service}.`,
                reason: "Incident declared from operations console.",
              })), "Incident declared (audited; MFA + recent auth enforced).");
            if (ok) setTitle("");
          }}>Declare</Btn>
        </div>
      </Card>
      <Card>
        <DataTable head={["Incident", "Severity", "Service", "Status", "Started", "Owner"]}>
          {incidents.map((i) => (
            <Row key={i.id} onClick={() => setSelected(i)}>
              <Cell><span className="font-semibold">{i.id}</span><br /><span className="text-xs text-muted">{i.title}</span></Cell>
              <Cell><Badge tone={i.severity === "SEV-1" || i.severity === "SEV-2" ? "error" : "warning"}>{i.severity}</Badge></Cell>
              <Cell>{i.service}</Cell>
              <Cell><Badge tone={statusTone(i.status)}>{i.status}</Badge></Cell>
              <Cell className="text-muted">{i.startedAt}</Cell>
              <Cell>{i.owner}</Cell>
            </Row>
          ))}
        </DataTable>
      </Card>
      {selected ? <IncidentDetailsDrawer incident={selected} onClose={() => setSelected(null)} /> : null}
    </div>
  );
}
