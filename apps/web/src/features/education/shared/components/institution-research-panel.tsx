"use client";
// B13/B14 live research panel for P37 (institution) and P38 (cohort).
// Reads GET /api/v1/institutions/:orgId/research (available, flags,
// metadata-only scoped collections) and creates scoped collections via
// POST /api/v1/research/collections (scope INSTITUTION or COHORT;
// backend requires institution.research.manage in that scope).
// Papers link to /research/[paperId]. Private libraries, annotations
// and notebooks never surface here. Rendered only in live mode — the
// guest demo preview keeps its labelled sample data unchanged.
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { ApiError } from "@/lib/api";
import { institutionsApi } from "../services/institutions.api";
import {
  Btn, Card, DialogShell, EmptyState, Field, StatusBadge, inputCls,
} from "./education-ui";

export function InstitutionResearchPanel({
  orgId, cohortId,
}: { orgId: string; cohortId?: string }) {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"PRIVATE" | "PUBLIC">("PRIVATE");
  const [formError, setFormError] = useState<string | null>(null);

  const research = useQuery({
    queryKey: ["institution", orgId, "research"],
    queryFn: () => institutionsApi.research(orgId),
    enabled: Boolean(orgId), retry: false, staleTime: 60_000,
  });

  const create = useMutation({
    mutationFn: () => institutionsApi.createResearchCollection({
      title: title.trim(),
      description: description.trim(),
      visibility,
      scope: cohortId ? "COHORT" : "INSTITUTION",
      organizationId: orgId,
      ...(cohortId ? { cohortId } : {}),
    }),
    onSuccess: () => {
      setCreating(false); setTitle(""); setDescription("");
      setVisibility("PRIVATE"); setFormError(null);
      void qc.invalidateQueries({ queryKey: ["institution", orgId, "research"] });
    },
    onError: (e) => setFormError(
      e instanceof ApiError ? e.message : "Could not create the collection. Retry.",
    ),
  });

  if (research.isLoading) {
    return <Card><p className="text-sm text-muted">Loading research collections…</p></Card>;
  }
  if (research.isError || !research.data) {
    const msg = research.error instanceof ApiError
      ? research.error.message : "Research collections could not be loaded.";
    return (
      <Card>
        <EmptyState title="Research unavailable" detail={msg} />
        <div className="mt-3 text-center">
          <Btn onClick={() => void research.refetch()}>Retry</Btn>
        </div>
      </Card>
    );
  }

  const data = research.data;
  const collections = cohortId
    ? data.collections.filter((c) => c.scope === "COHORT" && c.cohortId === cohortId)
    : data.collections;
  const scopeLabel = cohortId ? "cohort" : "institution";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {data.available
            ? `${collections.length} ${scopeLabel} research collection(s) — paper metadata only; private libraries and notes stay private.`
            : "Research is not available for this institution yet."}
          {data.available && !data.hasResearchCapability
            ? " This institution has no research-organization capability flag."
            : ""}
        </p>
        {data.available && data.canManageResearch ? (
          <Btn variant="primary" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" />New collection
          </Btn>
        ) : null}
      </div>

      {collections.length === 0 ? (
        <EmptyState
          title={`No ${scopeLabel} research collections yet`}
          detail={data.canManageResearch
            ? "Create the first collection, then add papers from the Research Collection."
            : "No collections are visible to you here yet. A research coordinator can create one."}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {collections.map((c) => (
            <Card key={c.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-display text-base font-bold text-ink">{c.title}</h3>
                <StatusBadge status={c.scope} />
              </div>
              {c.description ? (
                <p className="mt-1 text-sm text-muted">{c.description}</p>
              ) : null}
              <p className="mt-2 text-xs text-muted">
                {c.itemCount} paper(s) · {c.visibility.toLowerCase()}
                {c.owner?.name ? ` · by ${c.owner.name}` : ""}
                {c.isDemo ? " · demo" : ""}
              </p>
              {c.items.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {c.items.map((i) => (
                    <li key={i.paper.id} className="text-sm">
                      <Link
                        href={`/research/${encodeURIComponent(i.paper.id)}`}
                        className="font-medium text-ink underline-offset-2 hover:underline"
                      >
                        {i.paper.title}
                      </Link>
                      <span className="text-muted">
                        {i.paper.year ? ` (${i.paper.year})` : ""}
                        {i.paper.venue ? ` · ${i.paper.venue}` : ""}
                        {i.paper.oaStatus ? ` · ${i.paper.oaStatus}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-muted">
                  No papers yet — add them from the{" "}
                  <Link href="/research" className="underline underline-offset-2">
                    Research Collection
                  </Link>.
                </p>
              )}
            </Card>
          ))}
        </div>
      )}

      {creating ? (
        <DialogShell title={`New ${scopeLabel} research collection`} onClose={() => setCreating(false)}>
          <div className="space-y-4">
            <Field label="Title" error={formError ?? undefined}>
              <input
                value={title} onChange={(e) => setTitle(e.target.value)}
                className={inputCls} maxLength={200}
                placeholder="e.g. Machine learning reading list"
              />
            </Field>
            <Field label="Description (optional)">
              <textarea
                value={description} onChange={(e) => setDescription(e.target.value)}
                className={inputCls} maxLength={2000} rows={3}
              />
            </Field>
            <Field label="Visibility">
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as "PRIVATE" | "PUBLIC")}
                className={inputCls}
              >
                <option value="PRIVATE">Private — visible members only</option>
                <option value="PUBLIC">Public — metadata readable by anyone</option>
              </select>
            </Field>
            <p className="text-xs text-muted">
              Collections share paper metadata only. Members&apos; private
              libraries, annotations, notebooks and uploads are never shared.
            </p>
            <div className="flex justify-end gap-2">
              <Btn onClick={() => setCreating(false)}>Cancel</Btn>
              <Btn
                variant="primary"
                disabled={title.trim().length < 2 || create.isPending}
                onClick={() => create.mutate()}
              >
                {create.isPending ? "Creating…" : "Create collection"}
              </Btn>
            </div>
          </div>
        </DialogShell>
      ) : null}
    </div>
  );
}
