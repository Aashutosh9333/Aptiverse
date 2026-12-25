"use client";
// P30 Status & Analytics (B11): public incident publishing (separate
// from internal security incidents) and actual-data analytics with
// definitions. No SLA target exists, so none is reported.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import {
  Badge, Btn, Card, Cell, DataTable, EmptyState, Field, Input, Row, Select, Textarea, statusTone,
} from "../components/ops-ui";
import { DeniedOrError, label } from "./SupportManagement";
import { helpAdminApi, statusAdminApi, supportAdminApi } from "./help-admin.api";

const SERVICES = ["web", "learning", "auth", "projects", "recruitment", "messaging"];

export function StatusAnalyticsAdmin() {
  return (
    <div className="space-y-4">
      <Incidents />
      <Analytics />
    </div>
  );
}

function Incidents() {
  const qc = useQueryClient();
  const incidents = useQuery({ queryKey: ["admin-incidents"], queryFn: statusAdminApi.incidents, retry: false });
  const [form, setForm] = useState({
    title: "", summary: "", severity: "minor", status: "investigating",
    services: "web", published: false,
  });
  const [updateText, setUpdateText] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const act = useMutation({
    mutationFn: async (run: () => Promise<unknown>) => run(),
    onSuccess: () => { setError(""); qc.invalidateQueries({ queryKey: ["admin-incidents"] }); },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Action failed."),
  });
  return (
    <Card title="Public incidents & maintenance"
      desc="Only published incidents appear on the public status page. Internal security incidents are never exposed here.">
      {error ? <p className="mb-3 text-sm text-error-strong" role="alert">{error}</p> : null}
      {incidents.isLoading ? <p className="text-sm text-muted">Loading…</p>
        : incidents.error ? <DeniedOrError error={incidents.error} retry={() => incidents.refetch()} />
        : incidents.data!.items.length === 0
          ? <EmptyState title="No incidents" desc="Create a draft incident or scheduled maintenance below." />
          : (
            <DataTable head={["Incident", "Severity", "Status", "Published", "Actions"]}>
              {incidents.data!.items.map((incident) => (
                <Row key={incident.id}>
                  <Cell>
                    <span className="font-semibold">{incident.title}</span>
                    <br /><span className="text-xs text-muted">
                      {incident.publicId} · {incident.services.join(", ")} · {incident.updates.length} updates
                    </span>
                    <div className="mt-2 flex gap-2">
                      <Input aria-label="Incident update" placeholder="Add public update…"
                        value={updateText[incident.id] ?? ""}
                        onChange={(e) => setUpdateText({ ...updateText, [incident.id]: e.target.value })} />
                      <Btn disabled={!(updateText[incident.id] ?? "").trim() || act.isPending}
                        onClick={() => act.mutate(async () => {
                          await statusAdminApi.addUpdate(incident.id, incident.status, updateText[incident.id]);
                          setUpdateText({ ...updateText, [incident.id]: "" });
                        })}>
                        Post
                      </Btn>
                    </div>
                  </Cell>
                  <Cell><Badge tone={statusTone(incident.severity)}>{label(incident.severity)}</Badge></Cell>
                  <Cell>
                    <Select aria-label="Incident status" value={incident.status} className="w-auto"
                      onChange={(e) => act.mutate(() => statusAdminApi.update(incident.id, { status: e.target.value }))}>
                      {["investigating", "identified", "monitoring", "resolved",
                        "maintenance_scheduled", "maintenance_in_progress", "completed"]
                        .map((s) => <option key={s} value={s}>{label(s)}</option>)}
                    </Select>
                  </Cell>
                  <Cell>
                    <Btn onClick={() => act.mutate(() => statusAdminApi.update(incident.id, { published: !incident.published }))}>
                      {incident.published ? "Unpublish" : "Publish"}
                    </Btn>
                  </Cell>
                  <Cell className="text-muted">{new Date(incident.startedAt).toLocaleDateString()}</Cell>
                </Row>
              ))}
            </DataTable>
          )}
      <form className="mt-5 grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
        e.preventDefault();
        act.mutate(async () => {
          await statusAdminApi.create({
            title: form.title, summary: form.summary, severity: form.severity,
            status: form.status, published: form.published,
            services: form.services.split(",").map((s) => s.trim()).filter((s) => SERVICES.includes(s)),
          });
          setForm({ title: "", summary: "", severity: "minor", status: "investigating", services: "web", published: false });
        });
      }}>
        <Field label="Title"><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label="Services (comma separated: web, learning, auth, projects, recruitment, messaging)">
          <Input value={form.services} onChange={(e) => setForm({ ...form, services: e.target.value })} />
        </Field>
        <Field label="Summary"><Textarea rows={2} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Severity">
            <Select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
              {["minor", "major", "critical", "maintenance"].map((s) => <option key={s} value={s}>{label(s)}</option>)}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {["investigating", "identified", "monitoring", "maintenance_scheduled"]
                .map((s) => <option key={s} value={s}>{label(s)}</option>)}
            </Select>
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={form.published}
            onChange={(e) => setForm({ ...form, published: e.target.checked })} />
          Publish immediately (otherwise draft)
        </label>
        <Btn variant="primary" type="submit" disabled={act.isPending}>Create incident</Btn>
      </form>
    </Card>
  );
}

function Analytics() {
  const [days, setDays] = useState(30);
  const full = useQuery({
    queryKey: ["admin-help-analytics", days], queryFn: () => helpAdminApi.analytics(days), retry: false,
  });
  const limited = useQuery({
    queryKey: ["admin-support-analytics"], queryFn: supportAdminApi.analytics, retry: false,
    enabled: full.isError,
  });
  const data = (full.data?.item ?? limited.data?.item) as Record<string, unknown> | undefined;
  const definitions = (typeof data?.definitions === "string" ? { summary: data.definitions } : (data?.definitions ?? {})) as Record<string, string>;
  return (
    <Card title="Help & support analytics"
      desc="Actual recorded data only, with definitions. No SLA target is configured, so no SLA attainment is reported."
      action={(
        <Select aria-label="Analytics window" value={days} className="w-auto"
          onChange={(e) => setDays(Number(e.target.value))}>
          {[7, 30, 90, 365].map((d) => <option key={d} value={d}>Last {d} days</option>)}
        </Select>
      )}>
      {full.isLoading || (full.isError && limited.isLoading)
        ? <p className="text-sm text-muted">Loading…</p>
        : !data
          ? <DeniedOrError error={limited.error ?? full.error} retry={() => full.refetch()} />
          : (
            <div className="space-y-4">
              {full.isError ? (
                <Badge tone="warning">Limited operational view (support analytics permission)</Badge>
              ) : null}
              <pre className="overflow-x-auto rounded-xl bg-surface-subtle p-4 text-xs text-ink">
                {JSON.stringify(data, (key, value) => (key === "definitions" ? undefined : value), 2)}
              </pre>
              {Object.keys(definitions).length ? (
                <div>
                  <h3 className="font-display font-bold text-ink">Definitions</h3>
                  <ul className="mt-2 space-y-1 text-sm text-muted">
                    {Object.entries(definitions).map(([key, value]) => (
                      <li key={key}><span className="font-medium text-ink">{label(key)}:</span> {value}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          )}
    </Card>
  );
}
