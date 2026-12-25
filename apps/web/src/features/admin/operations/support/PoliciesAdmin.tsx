"use client";
// P30 Policies admin (B11). Technical publication is NOT legal approval:
// legal-review status is explicit, publishing needs the explicit
// admin.policies.publish permission + MFA/recent-auth (server-enforced).
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { Blocks } from "@/features/help/blocks";
import {
  Badge, Btn, Card, Cell, DataTable, DrawerShell, EmptyState, Field, Input, Row, Select, Textarea, statusTone,
} from "../components/ops-ui";
import { DeniedOrError, label } from "./SupportManagement";
import { blocksToText, policyAdminApi, textToBlocks } from "./help-admin.api";

export function PoliciesAdmin() {
  const [editing, setEditing] = useState<string | null>(null);
  const policies = useQuery({ queryKey: ["admin-policies"], queryFn: policyAdminApi.list, retry: false });
  return (
    <Card title="Policies"
      desc="Drafts are restricted. Only published, currently effective versions are public. Technical publication is not legal approval.">
      {policies.data?.legalNote ? (
        <p className="mb-4 rounded-xl bg-warning-soft p-3 text-sm text-warning-strong">{policies.data.legalNote}</p>
      ) : null}
      {policies.isLoading ? <p className="text-sm text-muted">Loading…</p>
        : policies.error ? <DeniedOrError error={policies.error} retry={() => policies.refetch()} />
        : policies.data!.items.length === 0 ? <EmptyState title="No policies" desc="Seeded drafts appear here." />
        : (
          <DataTable head={["Policy", "Status", "Legal review", "Current", "Draft", "Acceptances", "Actions"]}>
            {policies.data!.items.map((p) => (
              <Row key={p.id}>
                <Cell><span className="font-semibold">{p.title}</span><br />
                  <span className="text-xs text-muted">/info/{p.slug} · {label(p.acceptanceKind)}</span></Cell>
                <Cell><Badge tone={statusTone(p.status)}>{label(p.status)}</Badge></Cell>
                <Cell>
                  <Badge tone={p.legalReviewStatus === "approved" ? "success" : "warning"}>
                    {label(p.legalReviewStatus)}
                  </Badge>
                </Cell>
                <Cell>{p.currentVersionNumber ? `v${p.currentVersionNumber}` : "—"}</Cell>
                <Cell>{p.latestVersionStatus ? label(p.latestVersionStatus) : "—"}</Cell>
                <Cell>—</Cell>
                <Cell><Btn onClick={() => setEditing(p.id)}>Manage</Btn></Cell>
              </Row>
            ))}
          </DataTable>
        )}
      {editing ? <PolicyEditor id={editing} onClose={() => setEditing(null)} /> : null}
    </Card>
  );
}

function PolicyEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient();
  const detail = useQuery({
    queryKey: ["admin-policy", id], queryFn: () => policyAdminApi.detail(id), retry: false,
  });
  const [form, setForm] = useState({
    title: "", summary: "", body: "", changeSummary: "", materialChange: false,
    versionLabel: "", legalReviewStatus: "unreviewed", requiresAcceptance: false,
    acceptanceKind: "none", effectiveAt: "",
  });
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const item = detail.data?.item;
    if (item) {
      setForm((f) => ({
        ...f,
        title: item.draft?.title ?? item.title,
        summary: item.draft?.summary ?? "",
        body: item.draft ? blocksToText(item.draft.body) : "",
        changeSummary: item.draft?.changeSummary ?? "",
        materialChange: item.draft?.materialChange ?? false,
        versionLabel: item.draft?.versionLabel ?? "",
        legalReviewStatus: item.legalReviewStatus,
        requiresAcceptance: item.requiresAcceptance,
        acceptanceKind: item.acceptanceKind,
      }));
    }
  }, [detail.data]);
  const act = useMutation({
    mutationFn: async (run: () => Promise<unknown>) => run(),
    onSuccess: () => {
      setError("");
      qc.invalidateQueries({ queryKey: ["admin-policies"] });
      qc.invalidateQueries({ queryKey: ["admin-policy", id] });
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Action failed."),
  });
  const item = detail.data?.item;
  const saveDraft = () => policyAdminApi.saveDraft(id, {
    title: form.title, summary: form.summary, body: textToBlocks(form.body),
    changeSummary: form.changeSummary,
    ...(form.versionLabel ? { versionLabel: form.versionLabel } : {}),
    legalReviewStatus: form.legalReviewStatus,
    requiresAcceptance: form.requiresAcceptance,
    acceptanceKind: form.acceptanceKind,
  });
  return (
    <DrawerShell title={item ? item.title : "Policy"} onClose={onClose}>
      {detail.isLoading ? <p className="text-sm text-muted">Loading…</p>
        : detail.error ? <DeniedOrError error={detail.error} retry={() => detail.refetch()} />
        : item ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge tone={statusTone(item.status)}>{label(item.status)}</Badge>
              <Badge tone={item.legalReviewStatus === "approved" ? "success" : "warning"}>
                Legal review: {label(item.legalReviewStatus)}
              </Badge>
              <span className="text-xs text-muted">/info/{item.slug}</span>
            </div>
            <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning-strong">
              Publishing here is a technical action. It does not create legal approval;
              do not publish until qualified legal review is recorded as approved.
            </p>
            <Field label="Draft title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Summary"><Textarea rows={2} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
            <Field label="Version label"><Input value={form.versionLabel} onChange={(e) => setForm({ ...form, versionLabel: e.target.value })} placeholder="e.g. 1.0" /></Field>
            <Field label="Body (## heading, - list, > callout, ``` code)">
              <Textarea rows={14} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            </Field>
            <Field label="Change summary"><Input value={form.changeSummary} onChange={(e) => setForm({ ...form, changeSummary: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Legal review status">
                <Select value={form.legalReviewStatus} onChange={(e) => setForm({ ...form, legalReviewStatus: e.target.value })}>
                  <option value="unreviewed">Unreviewed</option>
                  <option value="in_review">In review</option>
                  <option value="approved">Approved (publish permission required)</option>
                </Select>
              </Field>
              <Field label="Acceptance kind">
                <Select value={form.acceptanceKind} onChange={(e) => setForm({ ...form, acceptanceKind: e.target.value })}>
                  <option value="none">None</option>
                  <option value="contractual">Contractual</option>
                  <option value="privacy_notice">Privacy notice</option>
                  <option value="optional">Optional</option>
                </Select>
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={form.materialChange}
                onChange={(e) => setForm({ ...form, materialChange: e.target.checked })} />
              Material change (notify users on publish)
            </label>
            <label className="flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={form.requiresAcceptance}
                onChange={(e) => setForm({ ...form, requiresAcceptance: e.target.checked })} />
              Requires explicit acceptance of each version
            </label>
            {error ? <p className="text-sm text-error-strong" role="alert">{error}</p> : null}
            {notice ? <p className="text-sm text-success-strong" role="status">{notice}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Btn variant="primary" disabled={act.isPending}
                onClick={() => act.mutate(async () => { await saveDraft(); setNotice("Draft saved."); })}>
                Save draft
              </Btn>
              <Btn disabled={act.isPending}
                onClick={() => act.mutate(async () => {
                  await saveDraft(); await policyAdminApi.submitReview(id);
                  setNotice("Submitted for review.");
                })}>
                Submit for review
              </Btn>
              <Btn onClick={() => setPreview(!preview)}>{preview ? "Hide preview" : "Preview"}</Btn>
            </div>
            {preview ? (
              <div className="rounded-xl border border-border p-4">
                <h3 className="mb-3 font-display text-xl font-bold text-ink">{form.title}</h3>
                <Blocks blocks={textToBlocks(form.body)} />
              </div>
            ) : null}
            <div className="space-y-3 rounded-xl border border-border p-4">
              <h3 className="font-display font-bold text-ink">Publish</h3>
              <Field label="Effective date/time (explicit; future dates schedule without replacing the current version)">
                <Input type="datetime-local" value={form.effectiveAt}
                  onChange={(e) => setForm({ ...form, effectiveAt: e.target.value })} />
              </Field>
              <Btn variant="primary" disabled={!form.effectiveAt || act.isPending}
                onClick={() => act.mutate(async () => {
                  await saveDraft();
                  const result = await policyAdminApi.publish(id, new Date(form.effectiveAt).toISOString(), form.materialChange);
                  setNotice(`Published. In-app notifications: ${result.notifications.inAppRecipients}; confirmed emails: ${result.notifications.emailConfirmed}. ${result.legalNote}`);
                })}>
                Publish version
              </Btn>
              <p className="text-xs text-muted">
                Requires the explicit admin.policies.publish permission plus MFA and recent
                authentication. Published versions are immutable.
              </p>
            </div>
            <section aria-label="Version history">
              <h3 className="font-display font-bold text-ink">Versions</h3>
              <ul className="mt-2 space-y-2 text-sm">
                {item.versions.map((v) => (
                  <li key={v.versionNumber} className="flex flex-wrap items-center gap-2">
                    <Badge tone={statusTone(v.status)}>v{v.versionLabel} · {label(v.status)}</Badge>
                    <span className="text-muted">
                      {v.effectiveAt ? `Effective ${new Date(v.effectiveAt).toLocaleDateString()}` : "Not effective"}
                      {v.publishedBy ? ` · by ${v.publishedBy}` : ""}
                      {` · ${v.acceptances} acceptances`}
                      {v.changeSummary ? ` · ${v.changeSummary}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : null}
    </DrawerShell>
  );
}
