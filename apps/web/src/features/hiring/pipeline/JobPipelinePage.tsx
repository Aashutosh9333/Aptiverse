"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import {
  formatMoney, recruitmentApi, type CandidateSummary,
} from "../recruitment.api";
import {
  ErrorState, LoadingState, MetricCard, StageBadge, btnGhost, btnPrimary,
  cardCls, formatDate, formatDateTime, inputCls,
} from "../recruitment-ui";

// P24 Job Pipeline — real Kanban + list (B06). Drag-and-drop persists via
// the move endpoint with optimistic update + rollback; an accessible move
// select mirrors drag for keyboard/screen-reader users.
const TABS = ["Pipeline", "Candidates", "Interviews", "Evaluations", "Offers", "Activity", "Analytics"] as const;

export function JobPipelinePage({ jobId }: { jobId: string }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Pipeline");
  const [orgId, setOrgId] = useState("");
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [skillFilter, setSkillFilter] = useState("");
  const [sort, setSort] = useState("submitted_desc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStage, setBulkStage] = useState("screening");
  const [bulkTag, setBulkTag] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [range, setRange] = useState("all");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 300);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("org");
    if (param) setOrgId(param);
  }, []);

  const orgsQuery = useQuery({
    queryKey: ["my-organizations"], queryFn: recruitmentApi.myOrganizations, retry: false,
  });
  const orgs = orgsQuery.data?.items ?? [];
  // Resolve organization: URL param, else find which of my orgs owns the job.
  const resolveQuery = useQuery({
    queryKey: ["resolve-job-org", jobId, orgs.map((o) => o.id).join(",")],
    enabled: !orgId && orgs.length > 0,
    retry: false,
    queryFn: async () => {
      for (const org of orgs) {
        try {
          const res = await recruitmentApi.jobs(org.id, {});
          if (res.items.some((j) => j.id === jobId)) return org.id;
        } catch { /* scoped out */ }
      }
      return "";
    },
  });
  const activeOrgId = orgId || resolveQuery.data || "";
  const org = orgs.find((o) => o.id === activeOrgId);
  const can = (permission: string) =>
    org?.permissions?.some((p) => p.permission === permission && p.grant !== "no") ?? false;

  const filters = useMemo(() => ({
    q: debouncedQ, stageKey: stageFilter, tagId: tagFilter,
    assignedToId: assigneeFilter, skill: skillFilter, sort,
  }), [debouncedQ, stageFilter, tagFilter, assigneeFilter, skillFilter, sort]);

  const pipelineQuery = useQuery({
    queryKey: ["pipeline", activeOrgId, jobId, filters],
    queryFn: () => recruitmentApi.pipeline(activeOrgId, jobId, filters),
    enabled: Boolean(activeOrgId), retry: false,
  });
  const listQuery = useQuery({
    queryKey: ["candidates", activeOrgId, jobId, filters, page],
    queryFn: () => recruitmentApi.candidates(activeOrgId, jobId, { ...filters, page, limit: 20 }),
    enabled: Boolean(activeOrgId) && tab === "Candidates", retry: false,
  });
  const teamQuery = useQuery({
    queryKey: ["job-team", activeOrgId, jobId],
    queryFn: () => recruitmentApi.team(activeOrgId, jobId),
    enabled: Boolean(activeOrgId), retry: false,
  });
  const tagsQuery = useQuery({
    queryKey: ["org-tags", activeOrgId],
    queryFn: () => recruitmentApi.tags(activeOrgId),
    enabled: Boolean(activeOrgId), retry: false,
  });
  const interviewsQuery = useQuery({
    queryKey: ["job-interviews", activeOrgId, jobId],
    queryFn: () => recruitmentApi.interviews(activeOrgId, jobId),
    enabled: Boolean(activeOrgId) && tab === "Interviews", retry: false,
  });
  const offersQuery = useQuery({
    queryKey: ["job-offers", activeOrgId, jobId],
    queryFn: () => recruitmentApi.offers(activeOrgId, jobId),
    enabled: Boolean(activeOrgId) && tab === "Offers", retry: false,
  });
  const evaluationsQuery = useQuery({
    queryKey: ["org-evaluations", activeOrgId],
    queryFn: () => recruitmentApi.orgEvaluations(activeOrgId),
    enabled: Boolean(activeOrgId) && tab === "Evaluations", retry: false,
  });
  const activityQuery = useQuery({
    queryKey: ["org-activity", activeOrgId],
    queryFn: () => recruitmentApi.activity(activeOrgId),
    enabled: Boolean(activeOrgId) && tab === "Activity", retry: false,
  });
  const analyticsQuery = useQuery({
    queryKey: ["job-analytics", activeOrgId, jobId, range],
    queryFn: () => recruitmentApi.analytics(activeOrgId, range, jobId),
    enabled: Boolean(activeOrgId) && tab === "Analytics", retry: false,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["pipeline", activeOrgId, jobId] });
    void queryClient.invalidateQueries({ queryKey: ["candidates", activeOrgId, jobId] });
    void queryClient.invalidateQueries({ queryKey: ["job-offers", activeOrgId, jobId] });
    void queryClient.invalidateQueries({ queryKey: ["job-interviews", activeOrgId, jobId] });
  };

  const move = useMutation({
    mutationFn: ({ candidate, stageKey }: { candidate: CandidateSummary; stageKey: string }) =>
      recruitmentApi.move(activeOrgId, candidate.id, {
        toStageKey: stageKey, version: candidate.version,
        ...(stageKey === "rejected"
          ? { confirm: true, rejectionReasonCode: "other" } : {}),
      }),
    onMutate: async ({ candidate, stageKey }) => {
      await queryClient.cancelQueries({ queryKey: ["pipeline", activeOrgId, jobId] });
      const key = ["pipeline", activeOrgId, jobId, filters];
      const previous = queryClient.getQueryData(key);
      queryClient.setQueryData(key, (old: unknown) => {
        const data = old as { item: { columns: { stage: { key: string; label: string }; total: number; candidates: CandidateSummary[] }[] } } | undefined;
        if (!data) return old;
        const columns = data.item.columns.map((col) => ({
          ...col,
          candidates: col.candidates.filter((c) => c.id !== candidate.id),
          total: col.stage.key === candidate.stageKey ? Math.max(0, col.total - 1)
            : col.stage.key === stageKey ? col.total + 1 : col.total,
        }));
        const target = columns.find((col) => col.stage.key === stageKey);
        if (target) target.candidates = [{ ...candidate, stageKey, stageLabel: target.stage.label }, ...target.candidates];
        return { ...data, item: { ...data.item, columns } };
      });
      return { previous, key };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(context.key, context.previous);
      setMsg(err instanceof Error ? `${err.message} (move rolled back)` : "Move failed and was rolled back.");
      invalidate();
    },
    onSuccess: (res) => {
      setMsg(`Moved ${res.item.candidateName} to ${res.item.stageLabel}. Candidate status: ${res.item.status}.`);
      invalidate();
    },
  });

  const requestMove = (candidate: CandidateSummary, stageKey: string) => {
    if (stageKey === candidate.stageKey) return;
    if (stageKey === "rejected" &&
      !window.confirm(`Reject ${candidate.candidateName}? This is a human decision and the candidate is notified without internal notes.`)) return;
    if (stageKey === "offer" || stageKey === "hired") {
      setMsg(stageKey === "offer"
        ? "Offer stage requires a sent offer — create and send it from the candidate page."
        : "Hired requires an accepted offer plus Confirm Hiring on the candidate page.");
      return;
    }
    move.mutate({ candidate, stageKey });
  };

  const bulk = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      recruitmentApi.bulk(activeOrgId, jobId, {
        applicationIds: [...selected], ...body,
      }),
    onSuccess: (res) => {
      setMsg(`Bulk ${res.item.action}: ${res.item.succeeded} succeeded, ${res.item.failed} failed.` +
        res.item.results.filter((r) => !r.ok).map((r) => ` ${r.error ?? ""}`).join(""));
      setSelected(new Set());
      invalidate();
    },
    onError: (err) => setMsg(err instanceof Error ? err.message : "Bulk action failed."),
  });

  const exportCsv = async () => {
    try {
      const csv = await recruitmentApi.exportCandidates(activeOrgId, jobId, [...selected]);
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      const a = document.createElement("a");
      a.href = url; a.download = "candidates-export.csv"; a.click();
      URL.revokeObjectURL(url);
      setMsg("Export downloaded (minimal PII: no email, phone, resume or notes).");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Export failed.");
    }
  };

  if (orgsQuery.isLoading || resolveQuery.isLoading)
    return <div className="mx-auto max-w-[1280px]"><LoadingState label="job pipeline" /></div>;
  if (orgsQuery.error)
    return <div className="mx-auto max-w-[1280px]"><ErrorState error={orgsQuery.error} title="Job Pipeline" /></div>;
  if (!activeOrgId)
    return (
      <div className="mx-auto max-w-[1280px]">
        <ErrorState error={new Error("This job is not in any organization you belong to, or your role is not assigned to it.")}
          title="Job Pipeline" />
        <Link href="/hire" className={`${btnPrimary} mt-4 inline-block`}>Back to Hiring Workspace</Link>
      </div>
    );
  if (pipelineQuery.isLoading)
    return <div className="mx-auto max-w-[1280px]"><LoadingState label="pipeline" /></div>;
  if (pipelineQuery.error || !pipelineQuery.data)
    return <div className="mx-auto max-w-[1280px]"><ErrorState error={pipelineQuery.error} title="Job Pipeline" /></div>;

  const { job } = pipelineQuery.data.item;
  const stages = pipelineQuery.data.item.columns.map((col) => ({
    key: col.stage.key, label: col.stage.label, total: col.total,
    candidates: col.candidates,
  }));
  const total = stages.reduce((sum, s) => sum + s.total, 0);
  const awaiting = stages.find((s) => s.key === "applied")?.total ?? 0;
  const interviews = stages.find((s) => s.key === "technical_interview")?.total ?? 0;
  const offers = stages.find((s) => s.key === "offer")?.total ?? 0;
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  const candidateCard = (c: CandidateSummary) => (
    <article key={c.id} draggable={can("pipeline.move")}
      onDragStart={() => setDragId(c.id)}
      onDragEnd={() => setDragId(null)}
      className="rounded-xl border border-border bg-surface p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <Link href={`/hire/applications/${c.id}?org=${activeOrgId}`}
            className="font-semibold text-ink hover:text-primary">{c.candidateName}</Link>
          <p className="text-xs text-muted">
            {c.email ?? "Contact hidden"} · {formatDate(c.submittedAt)}
          </p>
          {c.assignedTo ? <p className="text-xs text-muted">Assigned: {c.assignedTo.name}</p> : null}
          {c.tags.length ? (
            <p className="mt-1 flex flex-wrap gap-1">
              {c.tags.map((t) => (
                <span key={t.id} className="rounded-full bg-pill px-2 py-0.5 text-[11px] font-semibold">{t.name}</span>
              ))}
            </p>
          ) : null}
        </div>
        <label className="flex items-center gap-1 text-xs text-muted">
          <input type="checkbox" aria-label={`Select ${c.candidateName}`}
            checked={selected.has(c.id)} onChange={() => toggle(c.id)} />
        </label>
      </div>
      {can("pipeline.move") ? (
        <select aria-label={`Move ${c.candidateName} to stage`}
          className={`${inputCls} mt-2`} value={c.stageKey ?? ""}
          onChange={(e) => requestMove(c, e.target.value)}>
          {stages.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
      ) : null}
    </article>
  );

  return (
    <div className="mx-auto max-w-[1280px] space-y-4">
      <div>
        <Link href={`/hire?org=${activeOrgId}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
          <ArrowLeft size={15} /> Hiring Workspace
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight">{job.title}</h1>
            <p className="mt-1 text-sm text-muted">
              {org?.name} · {job.positions} position(s) · {total} candidates in pipeline
            </p>
          </div>
          <StageBadge label={job.status} />
        </div>
      </div>
      {msg ? <p role="status" className="text-sm font-medium text-primary-strong">{msg}</p> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Candidates" value={total} />
        <MetricCard label="Awaiting Review" value={awaiting} />
        <MetricCard label="In Technical Interview" value={interviews} />
        <MetricCard label="In Offer Stage" value={offers} />
      </div>

      <nav className="flex gap-1 overflow-x-auto border-b border-border" aria-label="Job sections">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} aria-current={tab === t ? "page" : undefined}
            className={`whitespace-nowrap px-3 py-2.5 text-sm font-semibold ${tab === t ? "border-b-2 border-primary text-primary-strong" : "text-muted hover:text-ink"}`}>
            {t}
          </button>
        ))}
      </nav>

      <article className={cardCls}>
        <div className="flex flex-wrap gap-2">
          <input aria-label="Search candidates" className={`${inputCls} max-w-xs`}
            placeholder="Search name or email…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select aria-label="Filter by stage" className={`${inputCls} w-auto`} value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}>
            <option value="">All stages</option>
            {stages.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
          <select aria-label="Filter by tag" className={`${inputCls} w-auto`} value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}>
            <option value="">All tags</option>
            {(tagsQuery.data?.items ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select aria-label="Filter by assignee" className={`${inputCls} w-auto`} value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}>
            <option value="">All assignees</option>
            {(teamQuery.data?.items ?? []).map((t) => (
              <option key={t.id} value={t.userId}>{t.name}</option>
            ))}
          </select>
          <input aria-label="Filter by represented skill" className={`${inputCls} max-w-[200px]`}
            placeholder="Represented skill…" value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)} />
          <select aria-label="Sort candidates" className={`${inputCls} w-auto`} value={sort}
            onChange={(e) => setSort(e.target.value)}>
            <option value="submitted_desc">Newest first</option>
            <option value="submitted_asc">Oldest first</option>
            <option value="updated_desc">Recently updated</option>
            <option value="name_asc">Name A–Z</option>
            <option value="stage_entered_asc">Longest in stage</option>
          </select>
        </div>
        <p className="mt-2 text-xs text-muted">
          Skill filter matches represented portfolio skills only; absence does
          not prove a candidate lacks the skill. No protected-attribute sorting.
        </p>
        {selected.size > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-pill p-3">
            <strong className="text-sm">{selected.size} selected</strong>
            {can("pipeline.move") ? (
              <>
                <select aria-label="Bulk move stage" className={`${inputCls} w-auto`} value={bulkStage}
                  onChange={(e) => setBulkStage(e.target.value)}>
                  {stages.filter((s) => !["offer", "hired", "withdrawn"].includes(s.key))
                    .map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                </select>
                <button className={btnGhost} onClick={() => bulk.mutate({ action: "move", toStageKey: bulkStage })}>Bulk Move</button>
              </>
            ) : null}
            <input aria-label="Bulk tag" className={`${inputCls} max-w-[160px]`} placeholder="Tag name"
              value={bulkTag} onChange={(e) => setBulkTag(e.target.value)} />
            <button className={btnGhost} disabled={!bulkTag.trim()}
              onClick={() => bulk.mutate({ action: "tag", tagName: bulkTag.trim() })}>Bulk Tag</button>
            {can("pipeline.move") ? (
              <button className={btnGhost} onClick={() => {
                if (window.confirm(`Reject ${selected.size} candidate(s)? Human decision; candidates are notified.`))
                  bulk.mutate({ action: "reject", confirm: true, rejectionReasonCode: "other" });
              }}>Bulk Reject</button>
            ) : null}
            {can("export") ? (
              <button className={btnGhost} onClick={() => void exportCsv()}>Export CSV (minimal PII)</button>
            ) : null}
            <button className={btnGhost} onClick={() => setSelected(new Set())}>Clear</button>
          </div>
        ) : null}
      </article>

      {tab === "Pipeline" ? (
        total === 0 ? (
          <section className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
            <h2 className="font-display text-xl font-bold">No candidates yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Publish the job on the Job Board; submitted applications will
              appear here in Applied. Drafts are never visible to organizations.
            </p>
          </section>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2" aria-label="Pipeline board">
            {stages.map((stage) => (
              <section key={stage.key}
                onDragOver={(e) => { if (can("pipeline.move")) e.preventDefault(); }}
                onDrop={(e) => {
                  e.preventDefault();
                  const candidate = stages.flatMap((s) => s.candidates).find((c) => c.id === dragId);
                  if (candidate) requestMove(candidate, stage.key);
                  setDragId(null);
                }}
                className="w-[280px] shrink-0 rounded-2xl border border-border bg-surface p-3">
                <header className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">{stage.label}</h2>
                  <span className="rounded-full bg-pill px-2 py-0.5 text-xs font-bold">{stage.total}</span>
                </header>
                <div className="mt-3 space-y-2">
                  {stage.candidates.map(candidateCard)}
                  {stage.total > stage.candidates.length ? (
                    <p className="text-xs text-muted">
                      Showing {stage.candidates.length} of {stage.total} — use Candidates tab to page through all.
                    </p>
                  ) : null}
                  {stage.candidates.length === 0 ? (
                    <p className="text-xs text-muted">No candidates in this stage.</p>
                  ) : null}
                </div>
              </section>
            ))}
          </div>
        )
      ) : null}

      {tab === "Candidates" ? (
        <article className={cardCls}>
          <h2 className="font-display font-bold">Candidates</h2>
          <div className="mt-4 space-y-2">
            {(listQuery.data?.items ?? []).map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
                <div className="flex items-center gap-3">
                  <input type="checkbox" aria-label={`Select ${c.candidateName}`}
                    checked={selected.has(c.id)} onChange={() => toggle(c.id)} />
                  <div>
                    <Link href={`/hire/applications/${c.id}?org=${activeOrgId}`} className="font-semibold hover:text-primary">
                      {c.candidateName}
                    </Link>
                    <p className="text-sm text-muted">{c.email ?? "Contact hidden"} · {formatDate(c.submittedAt)}</p>
                  </div>
                </div>
                <StageBadge label={c.stageLabel} />
              </div>
            ))}
            {listQuery.data && listQuery.data.items.length === 0
              ? <p className="text-sm text-muted">No candidates match these filters.</p> : null}
          </div>
          {listQuery.data ? (
            <div className="mt-4 flex items-center gap-3 text-sm">
              <button className={btnGhost} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <span>Page {listQuery.data.meta.page} of {listQuery.data.meta.pageCount} · {listQuery.data.meta.total} total</span>
              <button className={btnGhost}
                disabled={page >= listQuery.data.meta.pageCount}
                onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          ) : null}
        </article>
      ) : null}

      {tab === "Interviews" ? (
        <article className={cardCls}>
          <h2 className="font-display font-bold">Interviews</h2>
          <div className="mt-4 space-y-3">
            {(interviewsQuery.data?.items ?? []).map((i) => (
              <div key={i.id} className="rounded-xl border border-border p-4">
                <p className="font-semibold">{i.candidateName} · {i.title || i.kind}</p>
                <p className="text-sm text-muted">
                  {formatDateTime(i.scheduledAt, i.timezone)} · {i.durationMinutes} min · {i.type} · {i.status}
                  {i.participants.length ? ` · ${i.participants.map((p) => p.name).join(", ")}` : ""}
                </p>
              </div>
            ))}
            {interviewsQuery.data && interviewsQuery.data.items.length === 0
              ? <p className="text-sm text-muted">No interviews for this job yet. Schedule from a candidate page.</p> : null}
          </div>
        </article>
      ) : null}

      {tab === "Evaluations" ? (
        <article className={cardCls}>
          <h2 className="font-display font-bold">Evaluations</h2>
          <p className="text-sm text-muted">Submitted scorecards for this job. Evaluations never auto-decide.</p>
          <div className="mt-4 space-y-3">
            {(evaluationsQuery.data?.items ?? [])
              .filter((e) => (e as { jobId?: string }).jobId === jobId)
              .map((e) => {
                const ev = e as {
                  id: string; status: string; recommendation: string | null; overallScore: number | null;
                  evaluator?: { name: string };
                  application?: { id: string; fullName: string };
                };
                return (
                  <div key={ev.id} className="rounded-xl border border-border p-4">
                    <p className="font-semibold">{ev.application?.fullName}</p>
                    <p className="text-sm text-muted">
                      {ev.evaluator?.name} · {ev.status} · {ev.recommendation ?? "—"}
                      {ev.overallScore !== null ? ` · ${ev.overallScore}%` : ""}
                    </p>
                  </div>
                );
              })}
          </div>
        </article>
      ) : null}

      {tab === "Offers" ? (
        <article className={cardCls}>
          <h2 className="font-display font-bold">Offers</h2>
          <div className="mt-4 space-y-3">
            {(offersQuery.data?.items ?? []).map((o) => (
              <div key={o.id} className="rounded-xl border border-border p-4">
                <p className="font-semibold">{o.candidateName}</p>
                <p className="text-sm text-muted">
                  {o.current ? formatMoney(o.current.compensationAmount, o.current.currency, o.current.compensationPeriod) : ""}
                  {" "}· revision {o.currentRevision} · {o.status}
                </p>
                <Link className={`${btnGhost} mt-2 inline-block`}
                  href={`/hire/applications/${o.applicationId}?org=${activeOrgId}`}>Candidate</Link>
              </div>
            ))}
            {offersQuery.data && offersQuery.data.items.length === 0
              ? <p className="text-sm text-muted">No offers for this job yet.</p> : null}
            {offersQuery.error ? <p className="text-sm text-muted">Offers are not visible to your role.</p> : null}
          </div>
        </article>
      ) : null}

      {tab === "Activity" ? (
        <article className={cardCls}>
          <h2 className="font-display font-bold">Activity</h2>
          <div className="mt-4 space-y-2">
            {(activityQuery.data?.items ?? [])
              .map((a) => (
                <p key={a.id} className="text-sm">
                  {a.action.replace(/[._]/g, " ")}
                  <span className="block text-xs text-muted">{formatDateTime(a.createdAt)}</span>
                </p>
              ))}
            {activityQuery.error ? <p className="text-sm text-muted">Activity is limited to owner/admin/recruiter/hiring manager.</p> : null}
          </div>
        </article>
      ) : null}

      {tab === "Analytics" ? (
        <article className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display font-bold">Job Analytics</h2>
            <select aria-label="Analytics range" className={`${inputCls} w-auto`} value={range}
              onChange={(e) => setRange(e.target.value)}>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="all">All time</option>
            </select>
          </div>
          {analyticsQuery.data ? (
            <>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard label="Applications" value={analyticsQuery.data.item.totalApplications} />
                <MetricCard label="Hired" value={analyticsQuery.data.item.hired} />
                <MetricCard label="Offer Acceptance"
                  value={analyticsQuery.data.item.offerAcceptance.percent !== null
                    ? `${analyticsQuery.data.item.offerAcceptance.percent}%` : "—"}
                  hint={`${analyticsQuery.data.item.offerAcceptance.numerator}/${analyticsQuery.data.item.offerAcceptance.denominator}`} />
                <MetricCard label="Evaluations" value={analyticsQuery.data.item.evaluations.submitted} />
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead><tr className="border-b border-border">
                    <th className="py-2 pr-4">Stage</th><th className="py-2 pr-4">Reached</th><th className="py-2">From previous</th>
                  </tr></thead>
                  <tbody>
                    {analyticsQuery.data.item.conversions.map((c) => (
                      <tr key={c.stageKey} className="border-b border-border">
                        <td className="py-2 pr-4">{c.label}</td>
                        <td className="py-2 pr-4">{c.reached}</td>
                        <td className="py-2">
                          {c.fromPrevious?.percent !== null && c.fromPrevious
                            ? `${c.fromPrevious.percent}% (${c.fromPrevious.numerator}/${c.fromPrevious.denominator})`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : analyticsQuery.error
            ? <p className="mt-3 text-sm text-muted">Analytics are not available to your role.</p>
            : <LoadingState label="analytics" />}
        </article>
      ) : null}

      <article className={cardCls}>
        <h2 className="font-display font-bold">Hiring Team</h2>
        <div className="mt-3 space-y-2">
          {(teamQuery.data?.items ?? []).map((t) => (
            <p key={t.id} className="text-sm">
              <strong>{t.name}</strong> · {t.organizationRole ?? ""} · team {t.teamRole}
              <span className="text-muted"> · {t.workload.assignedCandidates} assigned · {t.workload.submittedEvaluations} evaluations</span>
            </p>
          ))}
          {teamQuery.data && teamQuery.data.items.length === 0
            ? <p className="text-sm text-muted">No hiring-team members yet. Add them in the Hiring Workspace.</p> : null}
        </div>
      </article>
    </div>
  );
}
