"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { formatSalary, jobsApi, type JobDto } from "@/features/career/shared/jobs.api";

// P20 Job Board — real catalogue (B05). TanStack Query server state,
// URL-synced filters, guest saves device-local + labelled, signed-in
// saves persisted. Demo vacancies are labelled fictional by the API.
const TABS = ["All Jobs", "Recommended", "Internships", "Entry Level", "Remote", "Saved Jobs"] as const;

function guestSaved(): string[] {
  try { return JSON.parse(localStorage.getItem("aptiverse-guest-saved-jobs") ?? "[]") as string[]; }
  catch { return []; }
}

export function JobBoard() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<(typeof TABS)[number]>("All Jobs");
  const [q, setQ] = useState("");
  const [place, setPlace] = useState("");
  const [category, setCategory] = useState("");
  const [employmentType, setEmploymentType] = useState("");
  const [workplaceType, setWorkplaceType] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [guest, setGuest] = useState<string[]>([]);
  const [alertName, setAlertName] = useState("");

  useEffect(() => {
    setGuest(guestSaved());
    const p = new URLSearchParams(window.location.search);
    if (p.get("q")) setQ(p.get("q") ?? "");
    if (p.get("location")) setPlace(p.get("location") ?? "");
    if (p.get("category")) setCategory(p.get("category") ?? "");
    if (p.get("tab") && (TABS as readonly string[]).includes(p.get("tab") ?? ""))
      setTab(p.get("tab") as (typeof TABS)[number]);
  }, []);
  useEffect(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (place) p.set("location", place);
    if (category) p.set("category", category);
    if (tab !== "All Jobs") p.set("tab", tab);
    window.history.replaceState(null, "", p.toString() ? `?${p}` : window.location.pathname);
  }, [q, place, category, tab]);

  const tabParams: Record<string, string | number | undefined> =
    tab === "Internships" ? { employmentType: "internship" }
    : tab === "Remote" ? { workplaceType: "remote" }
    : tab === "Entry Level" ? { experienceMax: 1 }
    : {};
  const listQuery = useQuery({
    queryKey: ["jobs", tab, q, place, category, employmentType, workplaceType, sort, page],
    queryFn: () => jobsApi.list({
      q, location: place, category, sort, page, limit: 20,
      employmentType: employmentType || tabParams.employmentType,
      workplaceType: workplaceType || tabParams.workplaceType,
      experienceMax: tabParams.experienceMax,
    }),
    enabled: tab !== "Recommended" && tab !== "Saved Jobs",
  });
  const recommendedQuery = useQuery({
    queryKey: ["jobs-recommended"], queryFn: jobsApi.recommended,
    enabled: tab === "Recommended", retry: false,
  });
  const savedQuery = useQuery({
    queryKey: ["saved-jobs"], queryFn: jobsApi.saved,
    enabled: tab === "Saved Jobs", retry: false,
  });
  const filtersQuery = useQuery({ queryKey: ["job-filters"], queryFn: jobsApi.filters });

  const jobs: JobDto[] = useMemo(() => {
    if (tab === "Recommended") return recommendedQuery.data?.items ?? [];
    if (tab === "Saved Jobs") {
      if (savedQuery.data) return savedQuery.data.items;
      return (listQuery.data?.items ?? []).filter((j) => guest.includes(j.id));
    }
    return listQuery.data?.items ?? [];
  }, [tab, listQuery.data, recommendedQuery.data, savedQuery.data, guest]);
  const selected = jobs.find((j) => j.id === selectedId) ?? jobs[0] ?? null;
  const unauthorized =
    (tab === "Recommended" && recommendedQuery.error instanceof ApiError && recommendedQuery.error.status === 401);
  const isGuestSavedTab = tab === "Saved Jobs" && savedQuery.error instanceof ApiError && savedQuery.error.status === 401;

  const saveMutation = useMutation({
    mutationFn: async (job: JobDto) => {
      const isSaved = job.saved || guest.includes(job.id);
      try {
        if (isSaved) await jobsApi.unsave(job.id); else await jobsApi.save(job.id);
        return { persisted: true, isSaved };
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          const next = isSaved ? guest.filter((id) => id !== job.id) : [...guest, job.id];
          localStorage.setItem("aptiverse-guest-saved-jobs", JSON.stringify(next));
          setGuest(next);
          return { persisted: false, isSaved };
        }
        throw err;
      }
    },
    onSuccess: ({ persisted, isSaved }) => {
      setMsg(persisted
        ? (isSaved ? "Removed from saved jobs." : "Saved to your account.")
        : (isSaved ? "Removed from device-local saved jobs (guest)." : "Saved on this device only — sign in to persist across devices."));
      void queryClient.invalidateQueries({ queryKey: ["jobs"] });
      void queryClient.invalidateQueries({ queryKey: ["saved-jobs"] });
    },
    onError: (err) => setMsg(err instanceof Error ? err.message : "Could not update saved jobs."),
  });
  const alertMutation = useMutation({
    mutationFn: () => jobsApi.createAlert({ name: alertName || q || "Job alert", query: q, filters: { category, place }, frequency: "weekly" }),
    onSuccess: () => { setMsg("Job alert saved. Email delivery runs only when a mail provider is configured."); setAlertName(""); },
    onError: (err) => setMsg(err instanceof ApiError && err.status === 401
      ? "Sign in to create job alerts."
      : err instanceof Error ? err.message : "Could not create alert."),
  });

  const loading = tab === "Recommended" ? recommendedQuery.isLoading
    : tab === "Saved Jobs" ? savedQuery.isLoading : listQuery.isLoading;
  const error = tab === "Recommended" ? recommendedQuery.error
    : tab === "Saved Jobs" && !isGuestSavedTab ? savedQuery.error : listQuery.error;

  return (
    <div className="mx-auto max-w-[1280px] space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Job Board</h1>
          <p className="text-sm text-muted">Real openings from Aptiverse organizations. Demo vacancies are labelled fictional.</p>
        </div>
        <Link href="/applications" className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">My Applications</Link>
      </header>
      {msg ? <p role="status" className="text-sm font-medium text-primary-strong">{msg}</p> : null}

      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap gap-2">
          <input aria-label="Search jobs" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Search title, company, skill…" className="min-w-[220px] flex-1 rounded-[10px] border border-border bg-surface px-3 py-2 text-sm" />
          <input aria-label="Location" value={place} onChange={(e) => { setPlace(e.target.value); setPage(1); }}
            placeholder="Location" className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm" />
          <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm">
            <option value="">All categories</option>
            {(filtersQuery.data?.categories ?? []).map((c) => <option key={c.value} value={c.value}>{c.value} ({c.count})</option>)}
          </select>
          <select aria-label="Employment type" value={employmentType} onChange={(e) => setEmploymentType(e.target.value)} className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm">
            <option value="">All types</option>
            {["full-time", "part-time", "internship", "contract", "freelance"].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select aria-label="Workplace" value={workplaceType} onChange={(e) => setWorkplaceType(e.target.value)} className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm">
            <option value="">All workplaces</option>
            {["remote", "hybrid", "on-site"].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm">
            <option value="newest">Newest</option>
            <option value="deadline">Deadline soonest</option>
            <option value="salary_desc">Salary high to low</option>
            <option value="salary_asc">Salary low to high</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
        <div className="mt-3 flex gap-1 overflow-x-auto border-b border-border" role="tablist" aria-label="Job tabs">
          {TABS.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => { setTab(t); setPage(1); }}
              className={`whitespace-nowrap px-3 py-2.5 text-sm font-semibold ${tab === t ? "border-b-2 border-primary text-primary-strong" : "text-muted hover:text-ink"}`}>{t}</button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input aria-label="Alert name" value={alertName} onChange={(e) => setAlertName(e.target.value)}
            placeholder="Alert name (optional)" className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm" />
          <button onClick={() => alertMutation.mutate()} className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">Create job alert</button>
          <span className="text-sm text-muted">
            {tab === "All Jobs" && listQuery.data ? `${listQuery.data.meta.total} eligible openings` : ""}
            {isGuestSavedTab ? "Guest saved jobs are device-local only." : ""}
          </span>
        </div>
      </section>

      {unauthorized ? (
        <section className="rounded-2xl border border-border bg-surface p-6 text-sm">
          <h2 className="font-display text-lg font-bold">Sign in for recommendations</h2>
          <p className="mt-1 text-muted">Recommendations use your represented portfolio skills with explained reasons. No sample recommendations are shown.</p>
        </section>
      ) : loading ? (
        <p className="text-sm text-muted">Loading jobs…</p>
      ) : error ? (
        <section className="rounded-2xl border border-border bg-surface p-6 text-sm">
          <h2 className="font-display text-lg font-bold">Could not load jobs</h2>
          <p className="mt-1 text-muted">{error instanceof Error ? error.message : "Network error."}</p>
          <button onClick={() => void listQuery.refetch()} className="mt-3 rounded-[10px] border border-border px-3 py-2 font-semibold">Retry</button>
        </section>
      ) : jobs.length === 0 ? (
        <section className="rounded-2xl border border-border bg-surface p-6 text-sm">
          <h2 className="font-display text-lg font-bold">No eligible jobs found</h2>
          <p className="mt-1 text-muted">Try clearing filters. Paused, closed and expired jobs are not listed.</p>
        </section>
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-[1.2fr_1fr]">
          <div className="space-y-3">
            {jobs.map((job) => {
              const isSaved = Boolean(job.saved) || guest.includes(job.id);
              return (
                <article key={job.id} className={`rounded-2xl border bg-surface p-5 ${selected?.id === job.id ? "border-primary ring-1 ring-primary" : "border-border"}`}>
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-filled font-display font-bold text-white">{job.organization.name[0]}</span>
                    <div className="min-w-0 flex-1">
                      <button onClick={() => setSelectedId(job.id)} className="text-left font-display text-lg font-bold hover:text-primary">{job.title}</button>
                      <p className="text-sm text-muted">
                        {job.organization.name}{job.organization.verified ? " · Verified organization" : ""}
                        {job.demoLabel ? ` · ${job.demoLabel}` : ""}
                      </p>
                    </div>
                    <button aria-label={isSaved ? "Unsave job" : "Save job"} onClick={() => saveMutation.mutate(job)}
                      className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">{isSaved ? "Saved" : "Save"}</button>
                    <Link href={`/jobs/${job.id}`} className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">View Job</Link>
                  </div>
                  <p className="mt-2 text-sm text-muted">
                    {job.location} · {job.workplaceType} · {job.employmentType} · {job.experience.minYears}
                    {job.experience.maxYears != null ? `–${job.experience.maxYears}` : "+"} years · {formatSalary(job)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[...job.skills.required, ...job.skills.preferred].map((s) => (
                      <span key={s} className="rounded-full border border-border px-2 py-0.5 text-xs">{s}</span>
                    ))}
                  </div>
                  {job.recommendationReasons?.length ? (
                    <ul className="mt-2 list-disc pl-5 text-sm text-muted">
                      {job.recommendationReasons.map((r) => <li key={r}>{r}</li>)}
                    </ul>
                  ) : null}
                  <p className="mt-2 text-xs text-muted">
                    {job.applicationMethod === "external" ? "External application" : "Apply on Aptiverse"}
                    {job.deadlineAt ? ` · Deadline ${new Date(job.deadlineAt).toLocaleDateString()}` : ""}
                  </p>
                </article>
              );
            })}
            {tab !== "Recommended" && tab !== "Saved Jobs" && listQuery.data && listQuery.data.meta.pageCount > 1 ? (
              <div className="flex items-center gap-2 text-sm">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-[10px] border border-border px-3 py-2 font-semibold disabled:opacity-50">Previous</button>
                <span>Page {page} of {listQuery.data.meta.pageCount}</span>
                <button disabled={!listQuery.data.meta.hasMore} onClick={() => setPage(page + 1)} className="rounded-[10px] border border-border px-3 py-2 font-semibold disabled:opacity-50">Next</button>
              </div>
            ) : null}
          </div>
          {selected ? (
            <aside className="rounded-2xl border border-border bg-surface p-5 xl:sticky xl:top-4">
              <h2 className="font-display text-xl font-bold">{selected.title}</h2>
              <p className="text-sm text-muted">{selected.organization.name} · {selected.location}</p>
              {selected.demoLabel ? <p className="mt-2 rounded-[10px] bg-warning-soft p-2 text-sm">{selected.demoLabel}</p> : null}
              <p className="mt-3 line-clamp-6 text-sm">{selected.description}</p>
              <p className="mt-3 text-sm font-semibold">{formatSalary(selected)}</p>
              <Link href={`/jobs/${selected.id}`} className="mt-4 inline-block rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-semibold text-white">
                {selected.applicationMethod === "external" ? "View external application" : "View & apply"}
              </Link>
            </aside>
          ) : null}
        </div>
      )}
    </div>
  );
}
