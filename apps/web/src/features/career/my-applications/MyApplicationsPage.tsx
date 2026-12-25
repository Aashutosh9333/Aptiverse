"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import {
  STATUS_LABELS, applicationsApi, type ApplicationDto,
} from "@/features/career/shared/jobs.api";
import { formatMoney, recruitmentApi } from "@/features/hiring/recruitment.api";
import { OpenConversationButton } from "@/features/communication/inbox/components/OpenConversationButton";

// P22 My Applications — real tracking (B05). Stats/list/timeline/interviews
// from the API; withdraw/discard/reschedule/track-external are explicit
// mutations with cache invalidation. No simulated recruiter decisions.
const TABS = [
  ["all", "All"], ["active", "Active"], ["drafts", "Drafts"],
  ["interviews", "Interviews"], ["offers", "Offers"], ["closed", "Closed"],
] as const;

export function MyApplicationsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<string>("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("updated");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [external, setExternal] = useState({ company: "", title: "", url: "" });
  const [showExternal, setShowExternal] = useState(false);
  const [infoResponses, setInfoResponses] = useState<Record<string, string>>({});

  const listQuery = useQuery({
    queryKey: ["my-applications", tab, q, sort, page],
    queryFn: () => applicationsApi.list({ tab: tab === "all" ? undefined : tab, q, sort, page, limit: 20 }),
    retry: false,
  });
  const analyticsQuery = useQuery({
    queryKey: ["application-analytics"], queryFn: applicationsApi.analytics, retry: false,
  });
  const interviewsQuery = useQuery({
    queryKey: ["my-interviews"], queryFn: applicationsApi.interviews, retry: false,
  });
  const offersQuery = useQuery({
    queryKey: ["my-offers"], queryFn: recruitmentApi.myOffers, retry: false,
  });
  const infoQuery = useQuery({
    queryKey: ["my-information-requests"],
    queryFn: recruitmentApi.myInformationRequests, retry: false,
  });
  const detailQuery = useQuery({
    queryKey: ["application", selectedId],
    queryFn: () => applicationsApi.get(selectedId!), enabled: Boolean(selectedId),
  });
  const timelineQuery = useQuery({
    queryKey: ["application-timeline", selectedId],
    queryFn: () => applicationsApi.timeline(selectedId!), enabled: Boolean(selectedId),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["my-applications"] });
    void queryClient.invalidateQueries({ queryKey: ["application-analytics"] });
    void queryClient.invalidateQueries({ queryKey: ["my-interviews"] });
    void queryClient.invalidateQueries({ queryKey: ["application"] });
    void queryClient.invalidateQueries({ queryKey: ["application-timeline"] });
    void queryClient.invalidateQueries({ queryKey: ["my-offers"] });
    void queryClient.invalidateQueries({ queryKey: ["my-information-requests"] });
  };
  const withdrawMutation = useMutation({
    mutationFn: (id: string) => applicationsApi.withdraw(id),
    onSuccess: () => { setMsg("Application withdrawn."); invalidate(); },
    onError: (err) => setMsg(err instanceof Error ? err.message : "Withdraw failed."),
  });
  const discardMutation = useMutation({
    mutationFn: (id: string) => applicationsApi.discardDraft(id),
    onSuccess: () => { setMsg("Draft discarded."); setSelectedId(null); invalidate(); },
    onError: (err) => setMsg(err instanceof Error ? err.message : "Discard failed."),
  });
  const externalMutation = useMutation({
    mutationFn: () => applicationsApi.trackExternal({
      company: external.company, title: external.title, url: external.url || null,
    }),
    onSuccess: () => {
      setMsg("External application tracked (self-reported; Aptiverse did not submit it).");
      setExternal({ company: "", title: "", url: "" }); setShowExternal(false); invalidate();
    },
    onError: (err) => setMsg(err instanceof Error ? err.message : "Could not track external application."),
  });
  const rescheduleMutation = useMutation({
    mutationFn: (id: string) => applicationsApi.reschedule(id, "Requested from My Applications"),
    onSuccess: () => { setMsg("Reschedule requested. The organization confirms the new time."); invalidate(); },
    onError: (err) => setMsg(err instanceof Error ? err.message : "Reschedule request failed."),
  });

  const offerMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "accept" | "decline" }) =>
      recruitmentApi.respondOffer(id, action),
    onSuccess: (_data, vars) => {
      setMsg(vars.action === "accept"
        ? "Offer accepted. The organization still confirms hiring separately."
        : "Offer declined.");
      invalidate();
    },
    onError: (err) => setMsg(err instanceof Error ? err.message : "Offer response failed."),
  });
  const infoMutation = useMutation({
    mutationFn: ({ id, response }: { id: string; response: string }) =>
      recruitmentApi.respondInformation(id, response),
    onSuccess: () => { setMsg("Response sent to the organization."); invalidate(); },
    onError: (err) => setMsg(err instanceof Error ? err.message : "Response failed."),
  });

  const unauthorized = listQuery.error instanceof ApiError && listQuery.error.status === 401;
  if (unauthorized) {
    return (
      <section className="mx-auto max-w-[1280px] rounded-2xl border border-border bg-surface p-6">
        <h1 className="font-display text-2xl font-bold">Sign in to see your applications</h1>
        <p className="mt-1 text-sm text-muted">Your applications, drafts and interviews are private to your account. No sample applications are shown.</p>
        <Link href="/jobs" className="mt-4 inline-block rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">Browse jobs</Link>
      </section>
    );
  }
  const stats = analyticsQuery.data?.item;
  const applications: ApplicationDto[] = listQuery.data?.items ?? [];
  const selected = detailQuery.data?.item;

  return (
    <div className="mx-auto max-w-[1280px] space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">My Applications</h1>
          <p className="text-sm text-muted">Track drafts, submissions, interviews and offers from real application records.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowExternal(!showExternal)} className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">Track external application</button>
          <Link href="/jobs" className="rounded-[10px] bg-primary-filled px-3 py-2 text-sm font-semibold text-white">Find jobs</Link>
        </div>
      </header>
      {msg ? <p role="status" className="text-sm font-medium text-primary-strong">{msg}</p> : null}

      {showExternal ? (
        <section className="rounded-2xl border border-border bg-surface p-4">
          <h2 className="font-display font-bold">Track an external application</h2>
          <p className="text-sm text-muted">Self-tracked only — Aptiverse did not submit it and the employer has not confirmed receipt.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input aria-label="External company" placeholder="Company" value={external.company}
              onChange={(e) => setExternal({ ...external, company: e.target.value })}
              className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm" />
            <input aria-label="External title" placeholder="Job title" value={external.title}
              onChange={(e) => setExternal({ ...external, title: e.target.value })}
              className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm" />
            <input aria-label="External URL" placeholder="URL (optional)" value={external.url}
              onChange={(e) => setExternal({ ...external, url: e.target.value })}
              className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm" />
            <button onClick={() => externalMutation.mutate()} disabled={!external.company || !external.title}
              className="rounded-[10px] bg-primary-filled px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Track</button>
          </div>
        </section>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" aria-label="Application overview">
        {[
          ["Active", stats?.active], ["Drafts", stats?.drafts],
          ["Interviews", stats?.upcomingInterviews], ["Offers", stats?.offers],
          ["Closed", stats?.closed],
        ].map(([label, value]) => (
          <article key={String(label)} className="rounded-2xl border border-border bg-surface p-4">
            <p className="text-sm text-muted">{String(label)}</p>
            <p className="font-display text-3xl font-bold">{typeof value === "number" ? value : "—"}</p>
          </article>
        ))}
      </section>
      {stats ? (
        <p className="text-sm text-muted">
          Response rate: {typeof stats.responseRate === "number" ? `${stats.responseRate}%` : "not enough data yet"} — {String(stats.responseRateNote ?? "")}
        </p>
      ) : null}
      {stats?.weekly?.length ? (
        <section className="rounded-2xl border border-border bg-surface p-4" aria-label="Application activity">
          <h2 className="font-display font-bold">Submissions, last 12 weeks</h2>
          <div className="mt-2 flex items-end gap-1" aria-hidden>
            {stats.weekly.map((w) => (
              <div key={w.weekStart} title={`${w.weekStart}: ${w.submitted}`}
                className="w-6 rounded-t bg-primary-filled" style={{ height: `${8 + w.submitted * 14}px` }} />
            ))}
          </div>
          <p className="mt-1 text-xs text-muted">{stats.weekly.map((w) => w.submitted).join(" · ")} submissions per week</p>
        </section>
      ) : null}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3">
          <section className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex gap-1 overflow-x-auto border-b border-border" role="tablist" aria-label="Application tabs">
              {TABS.map(([value, label]) => (
                <button key={value} role="tab" aria-selected={tab === value}
                  onClick={() => { setTab(value); setPage(1); }}
                  className={`whitespace-nowrap px-3 py-2.5 text-sm font-semibold ${tab === value ? "border-b-2 border-primary text-primary-strong" : "text-muted hover:text-ink"}`}>{label}</button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <input aria-label="Search applications" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}
                placeholder="Search company or title…" className="min-w-[200px] flex-1 rounded-[10px] border border-border bg-surface px-3 py-2 text-sm" />
              <select aria-label="Sort applications" value={sort} onChange={(e) => setSort(e.target.value)}
                className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm">
                <option value="updated">Recently updated</option>
                <option value="submitted">Recently submitted</option>
              </select>
            </div>
          </section>

          {listQuery.isLoading ? <p className="text-sm text-muted">Loading applications…</p>
          : listQuery.error ? (
            <section className="rounded-2xl border border-border bg-surface p-6 text-sm">
              <h2 className="font-display text-lg font-bold">Could not load applications</h2>
              <p className="mt-1 text-muted">{listQuery.error instanceof Error ? listQuery.error.message : "Network error."}</p>
              <button onClick={() => void listQuery.refetch()} className="mt-3 rounded-[10px] border border-border px-3 py-2 font-semibold">Retry</button>
            </section>
          ) : applications.length === 0 ? (
            <section className="rounded-2xl border border-border bg-surface p-6 text-sm">
              <h2 className="font-display text-lg font-bold">No applications here yet</h2>
              <p className="mt-1 text-muted">Apply from the Job Board or track an external application.</p>
            </section>
          ) : applications.map((app) => (
            <article key={app.id} className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <button onClick={() => setSelectedId(app.id)} className="text-left font-display text-lg font-bold hover:text-primary">
                    {app.job?.title ?? app.external?.title ?? "Application"}
                  </button>
                  <p className="text-sm text-muted">
                    {app.job?.organization.name ?? app.external?.company}
                    {app.source === "external" ? " · Self-tracked external" : ""}
                    {app.job?.demoLabel ? ` · ${app.job.demoLabel}` : ""}
                  </p>
                </div>
                <span className="rounded-full border border-border px-2 py-1 text-xs font-semibold">
                  {STATUS_LABELS[app.status] ?? app.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted">
                {app.submittedAt ? `Submitted ${new Date(app.submittedAt).toLocaleDateString()}` : `Updated ${new Date(app.updatedAt).toLocaleDateString()}`}
                {app.job ? ` · Job ${app.job.availability}` : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => setSelectedId(app.id)} className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">Details & timeline</button>
                {app.job ? <Link href={`/jobs/${app.job.id}`} className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">View job</Link> : null}
                {app.status === "DRAFT" ? (
                  <button onClick={() => discardMutation.mutate(app.id)} className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">Discard draft</button>
                ) : !["HIRED", "REJECTED", "WITHDRAWN"].includes(app.status) ? (
                  <button onClick={() => withdrawMutation.mutate(app.id)} className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">Withdraw</button>
                ) : null}
              </div>
            </article>
          ))}
          {listQuery.data && listQuery.data.meta.pageCount > 1 ? (
            <div className="flex items-center gap-2 text-sm">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-[10px] border border-border px-3 py-2 font-semibold disabled:opacity-50">Previous</button>
              <span>Page {page} of {listQuery.data.meta.pageCount}</span>
              <button disabled={!listQuery.data.meta.hasMore} onClick={() => setPage(page + 1)} className="rounded-[10px] border border-border px-3 py-2 font-semibold disabled:opacity-50">Next</button>
            </div>
          ) : null}
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-border bg-surface p-5" aria-label="Your offers">
            <h2 className="font-display text-lg font-bold">Offers</h2>
            {(offersQuery.data?.items ?? []).length === 0 ? (
              <p className="mt-1 text-sm text-muted">No offers yet. Offers appear here only when an organization sends one. Draft offers are never shown.</p>
            ) : (
              <ul className="mt-2 space-y-3 text-sm">
                {offersQuery.data!.items.map((o) => (
                  <li key={o.id} className="rounded-xl border border-border p-3">
                    <b>{o.current?.title ?? o.jobTitle}</b> — {o.organizationName}
                    <span className="block text-muted">
                      {o.current ? formatMoney(o.current.compensationAmount, o.current.currency, o.current.compensationPeriod) : ""}
                      {" "}· {o.current?.location} · {o.status}
                      {o.expiresAt ? ` · expires ${new Date(o.expiresAt).toLocaleDateString()}` : ""}
                      {o.current?.startDate ? ` · starts ${new Date(o.current.startDate).toLocaleDateString()}` : ""}
                    </span>
                    {o.current?.terms ? <span className="block text-muted">{o.current.terms}</span> : null}
                    {o.status === "sent" ? (
                      <span className="mt-2 flex gap-2">
                        <button
                          onClick={() => {
                            if (window.confirm("Accept this offer? Acceptance is not hiring and not an e-signature; the organization confirms hiring separately."))
                              offerMutation.mutate({ id: o.id, action: "accept" });
                          }}
                          className="rounded-[10px] bg-primary-filled px-3 py-2 text-sm font-semibold text-white">
                          Accept offer
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm("Decline this offer?"))
                              offerMutation.mutate({ id: o.id, action: "decline" });
                          }}
                          className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">
                          Decline
                        </button>
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-muted">Acceptance is not hiring and not an e-signature.</p>
          </section>
          <section className="rounded-2xl border border-border bg-surface p-5" aria-label="Information requests">
            <h2 className="font-display text-lg font-bold">Information requests</h2>
            {(infoQuery.data?.items ?? []).filter((r) => r.status === "pending").length === 0 ? (
              <p className="mt-1 text-sm text-muted">No open requests from organizations.</p>
            ) : (
              <ul className="mt-2 space-y-3 text-sm">
                {infoQuery.data!.items.filter((r) => r.status === "pending").map((r) => (
                  <li key={r.id}>
                    <b>{r.application.job?.title ?? "Application"}</b> — {r.application.job?.organization.name ?? ""}
                    <span className="block text-muted">{r.message}</span>
                    <textarea aria-label="Your response" value={infoResponses[r.id] ?? ""}
                      onChange={(e) => setInfoResponses({ ...infoResponses, [r.id]: e.target.value })}
                      className="mt-2 w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm"
                      placeholder="Your response…" />
                    <button disabled={!(infoResponses[r.id] ?? "").trim()}
                      onClick={() => infoMutation.mutate({ id: r.id, response: (infoResponses[r.id] ?? "").trim() })}
                      className="mt-2 rounded-[10px] bg-primary-filled px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                      Send response
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-display text-lg font-bold">Upcoming interviews</h2>
            {(interviewsQuery.data?.items ?? []).filter((i) => i.status === "scheduled").length === 0 ? (
              <p className="mt-1 text-sm text-muted">No interviews scheduled. Interviews appear here only when an organization schedules one.</p>
            ) : (
              <ul className="mt-2 space-y-3 text-sm">
                {interviewsQuery.data!.items.filter((i) => i.status === "scheduled").map((i) => (
                  <li key={i.id}>
                    <b>{i.job?.title ?? "Interview"}</b> — {new Date(i.scheduledAt).toLocaleString()} ({i.timezone}), {i.durationMinutes} min, {i.type}
                    {i.location ? ` · ${i.location}` : ""}
                    {i.meetingUrl ? <> · <a href={i.meetingUrl} target="_blank" rel="noreferrer" className="font-semibold underline">Meeting link</a></> : null}
                    <button onClick={() => rescheduleMutation.mutate(i.id)}
                      className="ml-2 rounded-[10px] border border-border px-2 py-1 text-xs font-semibold">Request reschedule</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {selected ? (
            <section className="rounded-2xl border border-border bg-surface p-5" aria-label="Application details">
              <h2 className="font-display text-lg font-bold">{selected.job?.title ?? selected.external?.title}</h2>
              <p className="text-sm text-muted">{STATUS_LABELS[selected.status] ?? selected.status} · {selected.source}</p>
              {selected.job && selected.status !== "DRAFT" ? (
                <div className="mt-3"><OpenConversationButton kind="application" id={selected.id} label="Message hiring team" /></div>
              ) : null}
              <h3 className="mt-4 font-display font-bold">Timeline</h3>
              <ol className="mt-1 space-y-2 text-sm">
                {(timelineQuery.data?.items ?? []).map((t) => (
                  <li key={t.id}>
                    <b>{STATUS_LABELS[t.toStatus] ?? t.toStatus}</b> — {new Date(t.createdAt).toLocaleString()}
                    {t.candidateNote ? <span className="block text-muted">{t.candidateNote}</span> : null}
                  </li>
                ))}
              </ol>
              {selected.documents?.length ? (
                <>
                  <h3 className="mt-4 font-display font-bold">Submitted documents</h3>
                  <ul className="mt-1 text-sm">{selected.documents.map((d) => <li key={d.id}>{d.fileName} ({d.kind})</li>)}</ul>
                </>
              ) : null}
              {selected.answers?.length ? (
                <>
                  <h3 className="mt-4 font-display font-bold">Screening answers</h3>
                  <ul className="mt-1 space-y-1 text-sm">
                    {selected.answers.map((a) => <li key={a.id}><b>{a.prompt}</b>: {String(a.value ?? "—")}</li>)}
                  </ul>
                </>
              ) : null}
              <button onClick={() => setSelectedId(null)} className="mt-4 rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">Close details</button>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
