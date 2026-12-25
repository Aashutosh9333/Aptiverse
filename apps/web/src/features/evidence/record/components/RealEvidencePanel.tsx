"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, api, authApi } from "@/lib/api";

interface EvidenceResponse {
  item: {
    id: string;
    submissionId: string;
    taskId: string | null;
    projectId: string | null;
    revision: number;
    reviewerName: string;
    criteriaPassed: number;
    criteriaTotal: number | null;
    totalScore: number | null;
    visibility: string;
    shareRevoked: boolean;
    inPortfolio: boolean;
    reviewRequestId: string | null;
    createdAt: string;
    submission: { contributorId: string; status: string };
  };
}

/**
 * P12 B03 integration: the real evidence record (issued only by legitimate
 * acceptance, exactly once) with owner visibility/revoke controls. The
 * illustrative record below stays labelled as sample.
 */
export function RealEvidencePanel({ evidenceId }: { evidenceId: string }) {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState("");
  const me = useQuery({ queryKey: ["me"], queryFn: authApi.me, retry: false, staleTime: 60_000 });
  const evidence = useQuery({
    queryKey: ["evidence", evidenceId],
    queryFn: () => api<EvidenceResponse>(`/api/v1/evidence/${encodeURIComponent(evidenceId)}`),
    enabled: Boolean(me.data?.user),
    retry: false,
  });
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: ["evidence", evidenceId] });
  const visibility = useMutation({
    mutationFn: (v: string) =>
      api(`/api/v1/evidence/${encodeURIComponent(evidenceId)}/visibility`, {
        method: "PATCH",
        body: JSON.stringify({ visibility: v }),
      }),
    onSuccess: () => { setMsg("Visibility updated."); invalidate(); },
    onError: (err) => setMsg(err instanceof ApiError ? `${err.message} (${err.code})` : "Update failed."),
  });
  const revoke = useMutation({
    mutationFn: () =>
      api(`/api/v1/evidence/${encodeURIComponent(evidenceId)}/revoke`, {
        method: "POST",
        body: "{}",
      }),
    onSuccess: () => { setMsg("Sharing revoked; evidence is private."); invalidate(); },
    onError: (err) => setMsg(err instanceof ApiError ? `${err.message} (${err.code})` : "Revoke failed."),
  });

  if (!me.data?.user) return null;
  if (evidence.isLoading) {
    return <p className="mb-4 rounded-2xl border border-border bg-surface p-5 text-sm text-muted">Loading live evidence record…</p>;
  }
  if (evidence.error || !evidence.data) {
    return (
      <section className="mb-4 rounded-2xl border border-border bg-surface p-5 text-sm text-muted" role="status">
        No live evidence record {evidenceId} is visible to your account. Evidence is
        issued only when a reviewer accepts a submission. The record below is an
        illustrative sample.
      </section>
    );
  }
  const e = evidence.data.item;
  const isOwner = me.data.user.id === e.submission.contributorId;
  return (
    <section className="mb-4 rounded-2xl border border-success/50 bg-surface p-5" aria-label="Live evidence record">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-bold">Verified Evidence {e.id}</h2>
        <span className="rounded-full bg-success-soft px-2.5 py-1 text-xs font-bold text-success-strong">
          {e.visibility}{e.shareRevoked ? " · sharing revoked" : ""}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        Accepted revision {e.revision} of{" "}
        <Link className="font-semibold text-primary underline" href={`/submissions/${e.submissionId.toLowerCase()}`}>{e.submissionId}</Link>
        {" "}· reviewed by {e.reviewerName} · {e.criteriaPassed}/{e.criteriaTotal ?? 10} required criteria
        {e.totalScore !== null ? ` · score ${e.totalScore}/100` : ""}
        {" "}· issued {new Date(e.createdAt).toLocaleString()}
      </p>
      <p className="mt-1 text-xs text-muted">
        Issued exactly once by the unified review engine on acceptance. This record
        verifies the reviewed revision only — it is not an expert certification.
      </p>
      {isOwner ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <label className="font-semibold">
            Visibility{" "}
            <select
              value={e.visibility}
              onChange={(ev) => visibility.mutate(ev.target.value)}
              className="rounded-[10px] border border-border bg-canvas px-3 py-2 font-medium"
              aria-label="Evidence visibility"
            >
              <option>Private</option>
              <option>Shared</option>
              <option>Public</option>
            </select>
          </label>
          <button
            disabled={revoke.isPending || e.shareRevoked}
            onClick={() => revoke.mutate()}
            className="rounded-[10px] border border-border px-4 py-2 font-semibold disabled:opacity-50"
          >
            Revoke Sharing
          </button>
        </div>
      ) : null}
      {msg ? <p role="status" className="mt-2 text-sm font-medium text-primary-strong">{msg}</p> : null}
      <p className="mt-3 text-xs text-muted">Illustrative sample record below — live record above is authoritative.</p>
    </section>
  );
}
