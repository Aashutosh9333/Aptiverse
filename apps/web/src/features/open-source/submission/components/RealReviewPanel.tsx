"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, api, authApi } from "@/lib/api";

interface HistoryResponse {
  item: {
    submissionId: string;
    title: string;
    status: string;
    outcome: string | null;
    revisionN: number;
    evidenceId: string | null;
    feedback: {
      id: string; category: string; text: string; response: string | null;
      resolved: boolean; visibility: string; revisionN: number | null;
      authorName: string;
    }[];
    revisions: { id: string; n: number; summary: string; createdAt: string }[];
  };
  cycles: {
    reviewRequestId: string; revisionN: number; status: string;
    outcome: string | null; createdAt: string; decidedAt: string | null;
  }[];
}

/**
 * P10 B03 integration: real review cycles, published feedback with
 * contributor responses, revision history and evidence link. The
 * illustrative timeline below stays labelled as sample.
 */
export function RealReviewPanel({ submissionId }: { submissionId: string }) {
  const queryClient = useQueryClient();
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const me = useQuery({ queryKey: ["me"], queryFn: authApi.me, retry: false, staleTime: 60_000 });
  const history = useQuery({
    queryKey: ["review-history", submissionId],
    queryFn: () =>
      api<HistoryResponse>(
        `/api/v1/reviews/${encodeURIComponent(submissionId)}/history`,
      ),
    enabled: Boolean(me.data?.user),
    retry: false,
  });
  const respond = useMutation({
    mutationFn: ({ id, response }: { id: string; response: string }) =>
      api(`/api/v1/review-feedback/${encodeURIComponent(id)}/response`, {
        method: "POST",
        body: JSON.stringify({ response }),
      }),
    onSuccess: () => {
      setMsg("Response saved.");
      void queryClient.invalidateQueries({ queryKey: ["review-history", submissionId] });
    },
    onError: (err) =>
      setMsg(err instanceof ApiError ? `${err.message} (${err.code})` : "Response failed."),
  });

  if (!me.data?.user) return null;
  if (history.isLoading) {
    return <p className="mb-4 rounded-2xl border border-border bg-surface p-5 text-sm text-muted">Loading live review status…</p>;
  }
  if (history.error || !history.data) {
    return (
      <section className="mb-4 rounded-2xl border border-border bg-surface p-5 text-sm text-muted" role="status">
        No live review cycle for {submissionId} yet — submit a revision to enter the review queue.
        The timeline below is an illustrative sample.
      </section>
    );
  }
  const { item, cycles } = history.data;
  const published = item.feedback.filter((f) => f.visibility === "published");
  return (
    <section className="mb-4 rounded-2xl border border-primary/40 bg-surface p-5" aria-label="Live review status">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-bold">Live Review Status</h2>
        <span className="rounded-full bg-pill px-2.5 py-1 text-xs font-bold text-primary-strong">
          {item.status.replace(/_/g, " ")}{item.outcome ? ` · ${item.outcome.replace(/_/g, " ")}` : ""}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        {item.title} · revision {item.revisionN} of {item.revisions.length}
        {item.evidenceId ? (
          <> · <Link className="font-semibold text-primary underline" href={`/evidence/${item.evidenceId.toLowerCase()}`}>Evidence {item.evidenceId}</Link></>
        ) : null}
      </p>
      <ul className="mt-3 space-y-1.5 text-sm text-muted">
        {cycles.map((c) => (
          <li key={c.reviewRequestId}>
            Revision {c.revisionN}: <b className="text-ink">{c.status.replace(/_/g, " ")}</b>
            {c.outcome ? ` — ${c.outcome.replace(/_/g, " ").toLowerCase()}` : ""}
            <span> · requested {new Date(c.createdAt).toLocaleString()}</span>
            {c.decidedAt ? <span> · decided {new Date(c.decidedAt).toLocaleString()}</span> : null}
          </li>
        ))}
      </ul>
      {published.length ? (
        <div className="mt-4 space-y-3">
          <h3 className="text-sm font-bold">Reviewer Feedback</h3>
          {published.map((f) => (
            <article key={f.id} className="rounded-xl bg-canvas p-4 text-sm">
              <p><b>{f.category}</b> <span className="text-muted">· revision {f.revisionN ?? "—"} · {f.authorName} · {f.resolved ? "resolved" : "open"}</span></p>
              <p className="mt-1">{f.text}</p>
              {f.response ? (
                <p className="mt-1 text-muted"><b className="text-ink">Your response:</b> {f.response}</p>
              ) : (
                <div className="mt-2 flex gap-2">
                  <input
                    value={responses[f.id] ?? ""}
                    onChange={(e) => setResponses((r) => ({ ...r, [f.id]: e.target.value }))}
                    placeholder="Respond to this feedback…"
                    aria-label={`Response to ${f.category} feedback`}
                    className="min-w-0 flex-1 rounded-[10px] border border-border bg-surface px-3 py-2 outline-none focus:border-primary"
                  />
                  <button
                    disabled={respond.isPending || !(responses[f.id] ?? "").trim()}
                    onClick={() => respond.mutate({ id: f.id, response: responses[f.id] })}
                    className="rounded-[10px] bg-primary-filled px-4 py-2 font-semibold text-white disabled:opacity-50"
                  >
                    Respond
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted">No published reviewer feedback yet.</p>
      )}
      {msg ? <p role="status" className="mt-2 text-sm font-medium text-primary-strong">{msg}</p> : null}
      <p className="mt-3 text-xs text-muted">Illustrative sample timeline below — live status above is authoritative.</p>
    </section>
  );
}
