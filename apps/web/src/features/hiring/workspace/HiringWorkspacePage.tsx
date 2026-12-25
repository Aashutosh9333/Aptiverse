"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3, Briefcase, Building2, Calendar, ClipboardCheck, FileText,
  Inbox, LayoutDashboard, Plus, Settings, ShieldCheck, UserPlus, Users,
} from "lucide-react";
import {
  formatMoney, recruitmentApi, type JobDto, type OrgDto,
} from "../recruitment.api";
import {
  ErrorState, LoadingState, MetricCard, StageBadge, btnGhost, btnPrimary,
  cardCls, formatDate, formatDateTime, inputCls,
} from "../recruitment-ui";

// P23 Hiring Workspace — real multi-organization ATS (B06). TanStack Query
// server state; organization selection in URL; permissions from the API
// (frontend hiding is convenience only, backend enforces every action).
const NAV = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Job Postings", icon: Briefcase },
  { label: "Candidates", icon: Users },
  { label: "Interviews", icon: Calendar },
  { label: "Evaluations", icon: ClipboardCheck },
  { label: "Offers", icon: FileText },
  { label: "Hiring Team", icon: ShieldCheck },
  { label: "Reports & Analytics", icon: BarChart3 },
  { label: "Company Profile", icon: Building2 },
  { label: "Workspace Settings", icon: Settings },
] as const;
type Section = (typeof NAV)[number]["label"];
const ROLES = ["owner", "admin", "recruiter", "hiring_manager", "interviewer", "viewer"];

export function HiringWorkspacePage() {
  const queryClient = useQueryClient();
  const [section, setSection] = useState<Section>("Overview");
  const [orgId, setOrgId] = useState<string>("");
  const [msg, setMsg] = useState("");
  const [range, setRange] = useState("30d");
  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const [showCreateJob, setShowCreateJob] = useState(false);
  const [jobQuery, setJobQuery] = useState("");
  const [jobStatus, setJobStatus] = useState("");
  const [candidateJobId, setCandidateJobId] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [preview, setPreview] = useState<JobDto | null>(null);

  const orgsQuery = useQuery({
    queryKey: ["my-organizations"], queryFn: recruitmentApi.myOrganizations, retry: false,
  });
  const orgs = orgsQuery.data?.items ?? [];
  const org: OrgDto | undefined = orgs.find((o) => o.id === orgId) ?? orgs[0];
  const activeOrgId = org?.id ?? "";
  const can = (permission: string) =>
    org?.permissions?.some((p) => p.permission === permission && p.grant !== "no") ?? false;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const invite = params.get("invite");
    if (invite) {
      recruitmentApi.acceptInvitation(invite)
        .then((res) => {
          setMsg(`Joined ${res.item.organizationName} as ${res.item.role}.`);
          setOrgId(res.item.organizationId);
          void queryClient.invalidateQueries({ queryKey: ["my-organizations"] });
        })
        .catch((err) => setMsg(err instanceof Error ? err.message : "Invitation failed."));
      window.history.replaceState(null, "", window.location.pathname);
    }
    const orgParam = params.get("org");
    if (orgParam) setOrgId(orgParam);
  }, [queryClient]);

  const dashboardQuery = useQuery({
    queryKey: ["org-dashboard", activeOrgId, range],
    queryFn: () => recruitmentApi.dashboard(activeOrgId, range),
    enabled: Boolean(activeOrgId), retry: false,
  });
  const jobsQuery = useQuery({
    queryKey: ["org-jobs", activeOrgId, jobQuery, jobStatus],
    queryFn: () => recruitmentApi.jobs(activeOrgId, { q: jobQuery, status: jobStatus }),
    enabled: Boolean(activeOrgId), retry: false,
  });
  const interviewsQuery = useQuery({
    queryKey: ["org-interviews", activeOrgId],
    queryFn: () => recruitmentApi.interviews(activeOrgId),
    enabled: Boolean(activeOrgId) && section === "Interviews", retry: false,
  });
  const offersQuery = useQuery({
    queryKey: ["org-offers", activeOrgId],
    queryFn: () => recruitmentApi.offers(activeOrgId),
    enabled: Boolean(activeOrgId) && section === "Offers", retry: false,
  });
  const evaluationsQuery = useQuery({
    queryKey: ["org-evaluations", activeOrgId],
    queryFn: () => recruitmentApi.orgEvaluations(activeOrgId),
    enabled: Boolean(activeOrgId) && section === "Evaluations", retry: false,
  });
  const membersQuery = useQuery({
    queryKey: ["org-members", activeOrgId],
    queryFn: () => recruitmentApi.members(activeOrgId),
    enabled: Boolean(activeOrgId) && section === "Hiring Team", retry: false,
  });
  const invitationsQuery = useQuery({
    queryKey: ["org-invitations", activeOrgId],
    queryFn: () => recruitmentApi.invitations(activeOrgId),
    enabled: Boolean(activeOrgId) && section === "Hiring Team" && can("members.manage"),
    retry: false,
  });
  const candidateJobForQuery = candidateJobId || (jobsQuery.data?.items[0]?.id ?? "");
  const candidatesQuery = useQuery({
    queryKey: ["org-candidates", activeOrgId, candidateJobForQuery],
    queryFn: () => recruitmentApi.candidates(activeOrgId, candidateJobForQuery, { limit: 50 }),
    enabled: Boolean(activeOrgId && candidateJobForQuery) && section === "Candidates",
    retry: false,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["org-dashboard", activeOrgId] });
    void queryClient.invalidateQueries({ queryKey: ["org-jobs", activeOrgId] });
    void queryClient.invalidateQueries({ queryKey: ["org-offers", activeOrgId] });
    void queryClient.invalidateQueries({ queryKey: ["org-interviews", activeOrgId] });
    void queryClient.invalidateQueries({ queryKey: ["org-members", activeOrgId] });
    void queryClient.invalidateQueries({ queryKey: ["org-invitations", activeOrgId] });
    void queryClient.invalidateQueries({ queryKey: ["my-organizations"] });
  };
  const act = useMutation({
    mutationFn: async (fn: () => Promise<unknown>) => fn(),
    onSuccess: () => { invalidate(); },
    onError: (err) => setMsg(err instanceof Error ? err.message : "Action failed."),
  });
  const run = (label: string, fn: () => Promise<unknown>) =>
    act.mutate(async () => { const r = await fn(); setMsg(label); return r; });

  const metrics = dashboardQuery.data?.item.metrics;
  const jobs = jobsQuery.data?.items ?? dashboardQuery.data?.item.jobs ?? [];
  const selectedCandidateJob = candidateJobId || jobs[0]?.id || "";

  const jobActions = (job: JobDto) => (
    <div className="flex flex-wrap gap-1.5">
      <Link href={`/hire/jobs/${job.id}?org=${activeOrgId}`} className={btnGhost}>Pipeline</Link>
      <button className={btnGhost} onClick={() => run("Preview loaded.", async () => {
        const res = await recruitmentApi.jobPreview(job.id); setPreview(res.item);
      })}>Preview</button>
      {can("jobs.publish") && job.status === "DRAFT" ? (
        <button className={btnGhost} onClick={() => run("Job published.", () => recruitmentApi.jobPublication(job.id, "publish"))}>Publish</button>
      ) : null}
      {can("jobs.publish") && job.status === "PUBLISHED" ? (
        <button className={btnGhost} onClick={() => run("Job paused.", () => recruitmentApi.jobPublication(job.id, "pause"))}>Pause</button>
      ) : null}
      {can("jobs.publish") && job.status === "PAUSED" ? (
        <button className={btnGhost} onClick={() => run("Job resumed.", () => recruitmentApi.jobPublication(job.id, "resume"))}>Resume</button>
      ) : null}
      {can("jobs.publish") && ["PUBLISHED", "PAUSED"].includes(job.status) ? (
        <button className={btnGhost} onClick={() => {
          if (window.confirm(`Close ${job.title}? Existing applications are preserved.`))
            run("Job closed.", () => recruitmentApi.jobPublication(job.id, "close"));
        }}>Close</button>
      ) : null}
      {can("jobs.publish") && job.status === "CLOSED" ? (
        <button className={btnGhost} onClick={() => run("Job reopened.", () => recruitmentApi.jobPublication(job.id, "reopen"))}>Reopen</button>
      ) : null}
      {can("jobs.publish") && job.status !== "ARCHIVED" ? (
        <button className={btnGhost} onClick={() => {
          if (window.confirm(`Archive ${job.title}?`))
            run("Job archived.", () => recruitmentApi.jobPublication(job.id, "archive"));
        }}>Archive</button>
      ) : null}
      {can("jobs.create") ? (
        <button className={btnGhost} onClick={() => run("Job duplicated as draft (no candidates copied).", () => recruitmentApi.duplicateJob(job.id))}>Duplicate</button>
      ) : null}
    </div>
  );

  const jobsTable = (
    <article className={cardCls}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold">Job Postings</h2>
          <p className="text-sm text-muted">Manage published opportunities and recruitment activity.</p>
        </div>
        <button className="text-sm font-semibold text-primary" onClick={() => setSection("Job Postings")}>View All Jobs →</button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <input aria-label="Search jobs" className={`${inputCls} max-w-xs`} placeholder="Search jobs…"
          value={jobQuery} onChange={(e) => setJobQuery(e.target.value)} />
        <select aria-label="Job status" className={`${inputCls} max-w-[180px]`}
          value={jobStatus} onChange={(e) => setJobStatus(e.target.value)}>
          <option value="">All statuses</option>
          {["DRAFT", "PUBLISHED", "PAUSED", "CLOSED", "ARCHIVED"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="mt-4 space-y-3">
        {jobs.length === 0 ? (
          <p className="text-sm text-muted">No job postings in your scope yet.</p>
        ) : jobs.map((job) => (
          <div key={job.id} className="rounded-xl border border-border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-ink">{job.title}</h3>
                <p className="text-sm text-muted">
                  {job.department || job.category} · {job.location || "Location not set"} · {job.workplaceType} · {job.employmentType}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {job.applicationCount ?? 0} applications · {job.awaitingReview ?? 0} awaiting review · {job.positions} position(s)
                  {job.deadlineAt ? ` · deadline ${formatDate(job.deadlineAt)}` : ""}
                </p>
                {job.isDemo ? <p className="mt-1 text-xs font-semibold text-primary-strong">Demo vacancy (fictional)</p> : null}
              </div>
              <StageBadge label={job.status} />
            </div>
            <div className="mt-3">{jobActions(job)}</div>
          </div>
        ))}
      </div>
    </article>
  );

  if (orgsQuery.isLoading) return <div className="mx-auto max-w-[1280px]"><LoadingState label="hiring workspace" /></div>;
  if (orgsQuery.error) return <div className="mx-auto max-w-[1280px]"><ErrorState error={orgsQuery.error} title="Hiring Workspace" /></div>;

  return (
    <div className="mx-auto max-w-[1280px] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] font-bold leading-tight">Hiring Workspace</h1>
          {org ? (
            <p className="mt-1 text-sm text-muted">
              <span className="mr-2 rounded-full bg-pill px-2.5 py-1 text-xs font-semibold text-primary-strong">
                ● {org.name} · {org.role}
              </span>
              {org.isDemo ? "Demo company (fictional). " : ""}
              {org.verified ? "Platform-verified organization." : `Verification: ${org.verification}.`}
              {org.status === "suspended" ? " Suspended — read-only." : ""}
            </p>
          ) : null}
          <p className="mt-2 text-sm text-muted">
            Manage your opportunities, review candidates and build exceptional teams.
            Human-led decisions only — no auto-reject or auto-shortlist.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {orgs.length > 0 ? (
            <select aria-label="Switch organization" className={`${inputCls} w-auto`}
              value={activeOrgId}
              onChange={(e) => {
                setOrgId(e.target.value); setSection("Overview");
                window.history.replaceState(null, "", `?org=${e.target.value}`);
              }}>
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.role})</option>)}
            </select>
          ) : null}
          <button className={btnGhost} onClick={() => setShowCreateOrg((v) => !v)}>
            <Building2 size={15} className="mr-1 inline" /> New Organization
          </button>
          {org && can("members.manage") ? (
            <button className={btnGhost} onClick={() => setSection("Hiring Team")}>
              <UserPlus size={15} className="mr-1 inline" /> Invite Team Member
            </button>
          ) : null}
          {org && can("jobs.create") ? (
            <button className={btnPrimary} onClick={() => setShowCreateJob((v) => !v)}>
              <Plus size={15} className="mr-1 inline" /> Create Job Posting
            </button>
          ) : null}
        </div>
      </div>
      {msg ? <p role="status" className="text-sm font-medium text-primary-strong">{msg}</p> : null}

      {showCreateOrg || orgs.length === 0 ? (
        <CreateOrgForm
          empty={orgs.length === 0}
          onDone={(id) => { setOrgId(id); setShowCreateOrg(false); invalidate(); setMsg("Organization created. You are the owner."); }}
          onError={setMsg}
        />
      ) : null}
      {org && showCreateJob ? (
        <CreateJobForm orgId={activeOrgId}
          onDone={() => { setShowCreateJob(false); invalidate(); setMsg("Draft job created. Publish it to appear on the Job Board."); }}
          onError={setMsg} />
      ) : null}
      {preview ? (
        <article className={cardCls} aria-label="Job preview">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-success-strong">● {preview.availability}</p>
              <h2 className="mt-1 font-display text-xl font-bold">{preview.title}</h2>
              <p className="text-sm text-muted">{preview.organization.name} · {preview.location}</p>
            </div>
            <button className={btnGhost} onClick={() => setPreview(null)}>Close preview</button>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted">{preview.description}</p>
          <p className="mt-2 text-xs text-muted">
            {preview.screeningQuestions?.length ?? 0} screening questions ·{" "}
            {(preview as JobDto & { hiringTeamCount?: number }).hiringTeamCount ?? 0} hiring-team members
          </p>
        </article>
      ) : null}

      {!org ? null : (
        <>
          <nav className="flex gap-1 overflow-x-auto border-b border-border" aria-label="Hiring workspace sections">
            {NAV.map(({ label, icon: Icon }) => (
              <button key={label} onClick={() => setSection(label)}
                aria-current={section === label ? "page" : undefined}
                className={`flex whitespace-nowrap items-center gap-1.5 px-3 py-2.5 text-sm font-semibold ${section === label ? "border-b-2 border-primary text-primary-strong" : "text-muted hover:text-ink"}`}>
                <Icon size={15} /> {label}
              </button>
            ))}
          </nav>

          {dashboardQuery.isLoading ? <LoadingState label="dashboard" /> : null}
          {dashboardQuery.error ? <ErrorState error={dashboardQuery.error} title="Hiring Workspace" /> : null}

          {section === "Overview" && dashboardQuery.data ? (
            jobs.length === 0 && (metrics?.totalApplications ?? 0) === 0 ? (
              <section className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-pill text-primary"><Inbox size={26} /></span>
                <h2 className="mt-4 font-display text-xl font-bold">Empty Hiring Workspace</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                  No job postings, candidates or interviews yet. Create your first job
                  posting — it will appear in the P20 Job Board after publishing.
                </p>
                {can("jobs.create") ? (
                  <button onClick={() => setShowCreateJob(true)} className={`${btnPrimary} mt-5`}>Create Job Posting</button>
                ) : null}
              </section>
            ) : (
              <>
                {metrics ? (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard label="Active Jobs" value={metrics.activeJobs} hint={`${metrics.draftJobs} drafts`} />
                    <MetricCard label="Total Applications" value={metrics.totalApplications} hint={`Range: ${metrics.range}`} />
                    <MetricCard label="Awaiting Review" value={metrics.awaitingReview} />
                    <MetricCard label="Interviews Scheduled" value={metrics.interviewsScheduled} hint={`${metrics.activeOffers} active offers · ${metrics.hired} hired`} />
                  </div>
                ) : (
                  <p className="text-sm text-muted">Your role sees assigned hiring work below; organization analytics are not available to interviewers.</p>
                )}
                {metrics ? (
                  <article className={cardCls}>
                    <h2 className="font-display font-bold">Recruitment Pipeline</h2>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      {metrics.stageCounts.map((s) => (
                        <div key={s.stageKey} className="rounded-xl bg-pill p-3">
                          <p className="text-xs font-semibold text-muted">{s.label}</p>
                          <p className="font-display text-xl font-bold">{s.count}</p>
                        </div>
                      ))}
                    </div>
                  </article>
                ) : null}
                <div className="grid items-start gap-4 xl:grid-cols-[2fr_1fr]">
                  <div className="space-y-4">
                    {jobsTable}
                    <article className={cardCls}>
                      <h2 className="font-display font-bold">Recent Applications</h2>
                      <div className="mt-3 space-y-2">
                        {dashboardQuery.data.item.recentApplications.length === 0
                          ? <p className="text-sm text-muted">No applications yet.</p>
                          : dashboardQuery.data.item.recentApplications.map((c) => (
                            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
                              <div>
                                <p className="font-semibold">{c.candidateName}</p>
                                <p className="text-sm text-muted">{c.jobTitle} · {formatDate(c.submittedAt)}</p>
                              </div>
                              <div className="flex items-center gap-2">
                                <StageBadge label={c.stageLabel} />
                                <Link className={btnGhost} href={`/hire/applications/${c.id}?org=${activeOrgId}`}>Review</Link>
                              </div>
                            </div>
                          ))}
                      </div>
                    </article>
                  </div>
                  <aside className="space-y-4">
                    <article className={cardCls}>
                      <h2 className="font-display font-bold">Upcoming Interviews</h2>
                      <div className="mt-3 space-y-2">
                        {dashboardQuery.data.item.upcomingInterviews.length === 0
                          ? <p className="text-sm text-muted">No interviews scheduled.</p>
                          : dashboardQuery.data.item.upcomingInterviews.map((i) => (
                            <p key={i.id} className="text-sm">
                              <strong>{i.candidateName}</strong> · {i.kind}<br />
                              <span className="text-muted">{formatDateTime(i.scheduledAt, i.timezone)}</span>
                            </p>
                          ))}
                      </div>
                    </article>
                    <article className={cardCls}>
                      <h2 className="font-display font-bold">Team Activity</h2>
                      <div className="mt-3 space-y-2">
                        {dashboardQuery.data.item.activity.length === 0
                          ? <p className="text-sm text-muted">No recorded activity in your scope.</p>
                          : dashboardQuery.data.item.activity.slice(0, 8).map((a) => (
                            <p key={a.id} className="text-sm">
                              {a.action.replace(/[._]/g, " ")}
                              <span className="block text-xs text-muted">{formatDateTime(a.createdAt)}</span>
                            </p>
                          ))}
                      </div>
                    </article>
                  </aside>
                </div>
              </>
            )
          ) : null}

          {section === "Job Postings" ? jobsTable : null}

          {section === "Candidates" ? (
            <article className={cardCls}>
              <h2 className="font-display font-bold">Candidates</h2>
              <p className="text-sm text-muted">Only candidates who submitted to your organization&apos;s jobs. Drafts are never visible.</p>
              <select aria-label="Candidate job" className={`${inputCls} mt-4 max-w-md`}
                value={selectedCandidateJob}
                onChange={(e) => setCandidateJobId(e.target.value)}>
                {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
              </select>
              <div className="mt-4 space-y-2">
                {(candidatesQuery.data?.items ?? []).map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
                    <div>
                      <p className="font-semibold">{c.candidateName}</p>
                      <p className="text-sm text-muted">{c.email ?? "Contact hidden for your role"} · {formatDate(c.submittedAt)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StageBadge label={c.stageLabel} />
                      <Link className={btnGhost} href={`/hire/applications/${c.id}?org=${activeOrgId}`}>Review</Link>
                    </div>
                  </div>
                ))}
                {candidatesQuery.data && candidatesQuery.data.items.length === 0
                  ? <p className="text-sm text-muted">No candidates for this job yet.</p> : null}
              </div>
              {selectedCandidateJob ? (
                <Link className={`${btnPrimary} mt-4 inline-block`}
                  href={`/hire/jobs/${selectedCandidateJob}?org=${activeOrgId}`}>
                  Open Job Pipeline
                </Link>
              ) : null}
            </article>
          ) : null}

          {section === "Interviews" ? (
            <article className={cardCls}>
              <h2 className="font-display font-bold">Interviews</h2>
              <p className="text-sm text-muted">Scheduled in Aptiverse; meeting links are recruiter-supplied. No external calendar sync is claimed.</p>
              <div className="mt-4 space-y-3">
                {(interviewsQuery.data?.items ?? []).map((i) => (
                  <div key={i.id} className="rounded-xl border border-border p-4">
                    <p className="font-semibold">{i.candidateName} · {i.title || i.kind}</p>
                    <p className="text-sm text-muted">
                      {i.job?.title} · {formatDateTime(i.scheduledAt, i.timezone)} · {i.durationMinutes} min · {i.type} · {i.status}
                    </p>
                    {i.participants.length ? (
                      <p className="text-sm text-muted">Interviewers: {i.participants.map((p) => p.name).join(", ")}</p>
                    ) : null}
                    {can("interviews.schedule") && i.status === "scheduled" ? (
                      <div className="mt-2 flex gap-2">
                        <button className={btnGhost} onClick={() => run("Interview completed.", () => recruitmentApi.interviewAction(activeOrgId, i.id, "complete"))}>Complete</button>
                        <button className={btnGhost} onClick={() => {
                          if (window.confirm("Cancel this interview?"))
                            run("Interview cancelled.", () => recruitmentApi.interviewAction(activeOrgId, i.id, "cancel"));
                        }}>Cancel</button>
                      </div>
                    ) : null}
                  </div>
                ))}
                {interviewsQuery.data && interviewsQuery.data.items.length === 0
                  ? <p className="text-sm text-muted">No upcoming interviews.</p> : null}
                {interviewsQuery.error ? <p className="text-sm text-muted">{interviewsQuery.error instanceof Error ? interviewsQuery.error.message : "Interviews unavailable for your role."}</p> : null}
              </div>
            </article>
          ) : null}

          {section === "Evaluations" ? (
            <article className={cardCls}>
              <h2 className="font-display font-bold">Evaluations</h2>
              <p className="text-sm text-muted">
                Human scorecards from the hiring team. Submitted evaluations are
                immutable and never auto-decide a candidate. The Technical
                Assessment pipeline stage is reviewed here — there is no separate
                simulated assessment engine.
              </p>
              <div className="mt-4 space-y-3">
                {(evaluationsQuery.data?.items ?? []).map((e) => {
                  const ev = e as {
                    id: string; status: string; recommendation: string | null;
                    overallScore: number | null;
                    evaluator?: { name: string };
                    application?: { id: string; fullName: string; job?: { title: string } };
                  };
                  return (
                    <div key={ev.id} className="rounded-xl border border-border p-4">
                      <p className="font-semibold">{ev.application?.fullName} · {ev.application?.job?.title}</p>
                      <p className="text-sm text-muted">
                        {ev.evaluator?.name} · {ev.status} · recommendation {ev.recommendation ?? "—"}
                        {ev.overallScore !== null ? ` · score ${ev.overallScore}%` : ""}
                      </p>
                      {ev.application ? (
                        <Link className={`${btnGhost} mt-2 inline-block`}
                          href={`/hire/applications/${ev.application.id}?org=${activeOrgId}`}>Open candidate</Link>
                      ) : null}
                    </div>
                  );
                })}
                {evaluationsQuery.data && evaluationsQuery.data.items.length === 0
                  ? <p className="text-sm text-muted">No evaluations yet.</p> : null}
              </div>
            </article>
          ) : null}

          {section === "Offers" ? (
            <article className={cardCls}>
              <h2 className="font-display font-bold">Offers</h2>
              <p className="text-sm text-muted">Draft → approval → sent → candidate response. Acceptance is not hiring and not an e-signature.</p>
              <div className="mt-4 space-y-3">
                {(offersQuery.data?.items ?? []).map((o) => (
                  <div key={o.id} className="rounded-xl border border-border p-4">
                    <p className="font-semibold">{o.candidateName} · {o.jobTitle}</p>
                    <p className="text-sm text-muted">
                      {o.current ? formatMoney(o.current.compensationAmount, o.current.currency, o.current.compensationPeriod) : ""}
                      {" "}· revision {o.currentRevision} · {o.status}
                      {o.expiresAt ? ` · expires ${formatDate(o.expiresAt)}` : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {o.status === "draft" && can("offers.create") ? (
                        <button className={btnGhost} onClick={() => run("Offer submitted for approval.", () => recruitmentApi.offerAction(activeOrgId, o.id, "submit_approval"))}>Submit for approval</button>
                      ) : null}
                      {o.status === "pending_approval" && can("offers.approve") ? (
                        <button className={btnGhost} onClick={() => run("Offer approved.", () => recruitmentApi.offerAction(activeOrgId, o.id, "approve"))}>Approve</button>
                      ) : null}
                      {o.status === "approved" && can("offers.create") ? (
                        <button className={btnGhost} onClick={() => {
                          if (window.confirm("Send this offer to the candidate?"))
                            run("Offer sent.", () => recruitmentApi.offerAction(activeOrgId, o.id, "send"));
                        }}>Send offer</button>
                      ) : null}
                      {!["accepted", "declined", "withdrawn", "expired"].includes(o.status) && can("offers.create") ? (
                        <button className={btnGhost} onClick={() => {
                          if (window.confirm("Withdraw this offer?"))
                            run("Offer withdrawn.", () => recruitmentApi.offerAction(activeOrgId, o.id, "withdraw"));
                        }}>Withdraw</button>
                      ) : null}
                      <Link className={btnGhost} href={`/hire/applications/${o.applicationId}?org=${activeOrgId}`}>Candidate</Link>
                    </div>
                  </div>
                ))}
                {offersQuery.data && offersQuery.data.items.length === 0
                  ? <p className="text-sm text-muted">No offers yet. Create one from a candidate review page.</p> : null}
                {offersQuery.error ? <p className="text-sm text-muted">Offers are not visible to your role.</p> : null}
              </div>
            </article>
          ) : null}

          {section === "Hiring Team" ? (
            <TeamSection
              orgId={activeOrgId} org={org} jobs={jobs}
              members={membersQuery.data?.items ?? []}
              membersError={membersQuery.error}
              invitations={invitationsQuery.data?.items ?? []}
              inviteLink={inviteLink} setInviteLink={setInviteLink}
              run={run} setMsg={setMsg} can={can}
            />
          ) : null}

          {section === "Reports & Analytics" ? (
            <AnalyticsSection orgId={activeOrgId} range={range} setRange={setRange} />
          ) : null}

          {section === "Company Profile" ? (
            <CompanyProfile org={org} canManage={can("org.manage")} run={run} />
          ) : null}

          {section === "Workspace Settings" ? (
            <article className={cardCls}>
              <h2 className="font-display font-bold">Workspace Settings</h2>
              <p className="mt-1 text-sm text-muted">
                Your role: <strong>{org.role}</strong> · Organization status: {org.status ?? "active"}
                {org.isDemo ? " · Demo company (fictional)" : ""}
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead><tr className="border-b border-border">
                    <th className="py-2 pr-4">Permission</th><th className="py-2">Your grant</th>
                  </tr></thead>
                  <tbody>
                    {(org.permissions ?? []).map((p) => (
                      <tr key={p.permission} className="border-b border-border">
                        <td className="py-2 pr-4">{p.permission}</td>
                        <td className="py-2">{p.grant === "yes" ? "Yes" : p.grant === "limited" ? "Limited (scoped)" : "No"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-muted">
                Limited grants are scoped to hiring-team jobs, assigned candidates
                or accepted-offer hiring as defined in the permission matrix.
                Platform admin and institution roles are separate and never
                granted by organization membership.
              </p>
            </article>
          ) : null}
        </>
      )}
    </div>
  );
}

function CreateOrgForm({ empty, onDone, onError }: {
  empty: boolean; onDone: (id: string) => void; onError: (m: string) => void;
}) {
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [headquarters, setHeadquarters] = useState("");
  const create = useMutation({
    mutationFn: () => recruitmentApi.createOrganization({ name, industry, headquarters }),
    onSuccess: (res) => onDone(res.item.id),
    onError: (err) => onError(err instanceof Error ? err.message : "Could not create organization."),
  });
  return (
    <section className={cardCls}>
      <h2 className="font-display text-lg font-bold">
        {empty ? "Create your hiring organization" : "New Organization"}
      </h2>
      <p className="mt-1 text-sm text-muted">
        You become the owner. Invite recruiters, hiring managers, interviewers
        and viewers with scoped permissions.
      </p>
      <form className="mt-4 grid gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
        <input aria-label="Organization name" required minLength={2} className={inputCls}
          placeholder="Organization name" value={name} onChange={(e) => setName(e.target.value)} />
        <input aria-label="Industry" className={inputCls} placeholder="Industry"
          value={industry} onChange={(e) => setIndustry(e.target.value)} />
        <input aria-label="Headquarters" className={inputCls} placeholder="Headquarters"
          value={headquarters} onChange={(e) => setHeadquarters(e.target.value)} />
        <button className={btnPrimary} disabled={create.isPending}>Create Organization</button>
      </form>
    </section>
  );
}

function CreateJobForm({ orgId, onDone, onError }: {
  orgId: string; onDone: () => void; onError: (m: string) => void;
}) {
  const [form, setForm] = useState({
    title: "", department: "Engineering", location: "", description: "",
    skills: "", salaryMin: "", salaryMax: "", positions: "1",
    employmentType: "full-time", workplaceType: "hybrid", deadline: "",
    screening: "",
  });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const create = useMutation({
    mutationFn: async () => {
      const res = await recruitmentApi.createJob(orgId, {
        title: form.title, department: form.department, location: form.location,
        description: form.description,
        requiredSkills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
        salaryMin: form.salaryMin ? Number(form.salaryMin) : null,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : null,
        positions: Number(form.positions) || 1,
        employmentType: form.employmentType, workplaceType: form.workplaceType,
        deadlineAt: form.deadline ? new Date(form.deadline).toISOString() : null,
      });
      if (form.screening.trim()) {
        await recruitmentApi.addScreeningQuestion(res.item.id, {
          prompt: form.screening.trim(), type: "long_text", required: true, position: 0,
        });
      }
      return res;
    },
    onSuccess: onDone,
    onError: (err) => onError(err instanceof Error ? err.message : "Could not create job."),
  });
  return (
    <section className={cardCls} aria-label="Create job posting">
      <h2 className="font-display text-lg font-bold">Create Job Posting</h2>
      <p className="text-sm text-muted">Saved as a draft. Screening questions can only change while drafting.</p>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
        <input aria-label="Job title" required minLength={3} className={inputCls} placeholder="Job title"
          value={form.title} onChange={(e) => set("title", e.target.value)} />
        <input aria-label="Department" className={inputCls} placeholder="Department"
          value={form.department} onChange={(e) => set("department", e.target.value)} />
        <input aria-label="Location" className={inputCls} placeholder="Location"
          value={form.location} onChange={(e) => set("location", e.target.value)} />
        <input aria-label="Required skills" className={inputCls} placeholder="Required skills (comma separated)"
          value={form.skills} onChange={(e) => set("skills", e.target.value)} />
        <textarea aria-label="Description" className={`${inputCls} sm:col-span-2`} placeholder="Job description"
          value={form.description} onChange={(e) => set("description", e.target.value)} />
        <input aria-label="Salary minimum" type="number" min={0} className={inputCls} placeholder="Salary min (annual)"
          value={form.salaryMin} onChange={(e) => set("salaryMin", e.target.value)} />
        <input aria-label="Salary maximum" type="number" min={0} className={inputCls} placeholder="Salary max (annual)"
          value={form.salaryMax} onChange={(e) => set("salaryMax", e.target.value)} />
        <input aria-label="Positions" type="number" min={1} className={inputCls} placeholder="Positions"
          value={form.positions} onChange={(e) => set("positions", e.target.value)} />
        <input aria-label="Deadline" type="date" className={inputCls}
          value={form.deadline} onChange={(e) => set("deadline", e.target.value)} />
        <select aria-label="Employment type" className={inputCls} value={form.employmentType}
          onChange={(e) => set("employmentType", e.target.value)}>
          {["full-time", "part-time", "internship", "contract", "freelance"].map((t) => <option key={t}>{t}</option>)}
        </select>
        <select aria-label="Workplace type" className={inputCls} value={form.workplaceType}
          onChange={(e) => set("workplaceType", e.target.value)}>
          {["hybrid", "remote", "on-site"].map((t) => <option key={t}>{t}</option>)}
        </select>
        <input aria-label="Screening question" className={`${inputCls} sm:col-span-2`}
          placeholder="Optional screening question (job-related only)"
          value={form.screening} onChange={(e) => set("screening", e.target.value)} />
        <button className={btnPrimary} disabled={create.isPending}>Save Draft Job</button>
      </form>
    </section>
  );
}

function TeamSection(props: {
  orgId: string; org: OrgDto; jobs: JobDto[];
  members: { id: string; userId: string; name: string; email: string | null; role: string; status: string }[];
  membersError: unknown;
  invitations: { id: string; email: string; role: string; status: string; expiresAt: string }[];
  inviteLink: string; setInviteLink: (v: string) => void;
  run: (label: string, fn: () => Promise<unknown>) => void;
  setMsg: (m: string) => void;
  can: (p: string) => boolean;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("recruiter");
  const [teamJobId, setTeamJobId] = useState("");
  const [teamUserId, setTeamUserId] = useState("");
  const [teamRole, setTeamRole] = useState("interviewer");
  const [canViewDocs, setCanViewDocs] = useState(false);
  const selectedJob = teamJobId || props.jobs[0]?.id || "";
  const teamQuery = useQuery({
    queryKey: ["job-team", props.orgId, selectedJob],
    queryFn: () => recruitmentApi.team(props.orgId, selectedJob),
    enabled: Boolean(selectedJob), retry: false,
  });
  return (
    <div className="space-y-4">
      <article className={cardCls}>
        <h2 className="font-display font-bold">Hiring Team</h2>
        <p className="text-sm text-muted">
          Organization roles control permissions; hiring-team assignment scopes
          managers, interviewers and viewers to specific jobs.
        </p>
        {props.membersError ? (
          <p className="mt-3 text-sm text-muted">Member list is limited to owner/admin/recruiter/hiring manager.</p>
        ) : (
          <div className="mt-4 space-y-2">
            {props.members.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
                <div>
                  <p className="font-semibold">{m.name}</p>
                  <p className="text-sm text-muted">{m.email ?? ""} · {m.role} · {m.status}</p>
                </div>
                {props.can("members.manage") ? (
                  <div className="flex flex-wrap gap-2">
                    <select aria-label={`Role for ${m.name}`} className={`${inputCls} w-auto`} value={m.role}
                      onChange={(e) => props.run("Member role updated.", () =>
                        recruitmentApi.updateMember(props.orgId, m.id, { role: e.target.value }))}>
                      {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                    {m.status === "active" ? (
                      <button className={btnGhost} onClick={() => props.run("Member suspended; access revoked.", () =>
                        recruitmentApi.updateMember(props.orgId, m.id, { status: "suspended" }))}>Suspend</button>
                    ) : (
                      <button className={btnGhost} onClick={() => props.run("Member reactivated.", () =>
                        recruitmentApi.updateMember(props.orgId, m.id, { status: "active" }))}>Reactivate</button>
                    )}
                    <button className={btnGhost} onClick={() => {
                      if (window.confirm(`Remove ${m.name} from the organization?`))
                        props.run("Member removed.", () => recruitmentApi.removeMember(props.orgId, m.id));
                    }}>Remove</button>
                    {props.org.role === "owner" && m.role !== "owner" && m.status === "active" ? (
                      <button className={btnGhost} onClick={() => {
                        if (window.confirm(`Transfer ownership to ${m.name}? You become admin.`))
                          props.run("Ownership transferred.", () => recruitmentApi.transferOwnership(props.orgId, m.id));
                      }}>Transfer ownership</button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </article>

      {props.can("members.manage") ? (
        <article className={cardCls}>
          <h2 className="font-display font-bold">Invite Team Member</h2>
          <p className="text-sm text-muted">
            Email delivery is not configured; you receive a secure single-use
            link to share yourself. The invitee must sign in with the invited email.
          </p>
          <form className="mt-4 flex flex-wrap gap-2" onSubmit={(e) => {
            e.preventDefault();
            props.run("Invitation created. Share the secure link below.", async () => {
              const res = await recruitmentApi.invite(props.orgId, { email, role });
              props.setInviteLink(`${window.location.origin}${res.inviteLink}`);
              setEmail("");
              return res;
            });
          }}>
            <input aria-label="Invite email" type="email" required className={`${inputCls} max-w-xs`}
              placeholder="teammate@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <select aria-label="Invite role" className={`${inputCls} w-auto`} value={role}
              onChange={(e) => setRole(e.target.value)}>
              {ROLES.filter((r) => r !== "owner").map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <button className={btnPrimary}>Create Invitation</button>
          </form>
          {props.inviteLink ? (
            <p className="mt-3 break-all rounded-xl bg-pill p-3 text-sm" role="status">
              Secure invite link (shown once): {props.inviteLink}
            </p>
          ) : null}
          <div className="mt-4 space-y-2">
            {props.invitations.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
                <p className="text-sm">{i.email} · {i.role} · {i.status} · expires {formatDate(i.expiresAt)}</p>
                {i.status === "pending" ? (
                  <button className={btnGhost} onClick={() => props.run("Invitation revoked.", () =>
                    recruitmentApi.revokeInvitation(props.orgId, i.id))}>Revoke</button>
                ) : null}
              </div>
            ))}
          </div>
        </article>
      ) : null}

      <article className={cardCls}>
        <h2 className="font-display font-bold">Job Hiring Team</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <select aria-label="Team job" className={`${inputCls} max-w-md`} value={selectedJob}
            onChange={(e) => setTeamJobId(e.target.value)}>
            {props.jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
          </select>
        </div>
        <div className="mt-4 space-y-2">
          {(teamQuery.data?.items ?? []).map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
              <div>
                <p className="font-semibold">{t.name}</p>
                <p className="text-sm text-muted">
                  {t.organizationRole ?? ""} · team {t.teamRole} · documents {t.canViewDocuments ? "allowed" : "not granted"}
                  {" "}· {t.workload.assignedCandidates} assigned · {t.workload.submittedEvaluations} evaluations · {t.workload.upcomingInterviews} interviews
                </p>
              </div>
              {props.can("team.manage") ? (
                <button className={btnGhost} onClick={() => props.run("Team member removed.", () =>
                  recruitmentApi.removeTeamMember(props.orgId, selectedJob, t.id))}>Remove from job</button>
              ) : null}
            </div>
          ))}
          {teamQuery.data && teamQuery.data.items.length === 0
            ? <p className="text-sm text-muted">No hiring-team members for this job yet.</p> : null}
        </div>
        {props.can("team.manage") && props.members.length > 0 ? (
          <form className="mt-4 flex flex-wrap items-center gap-2" onSubmit={(e) => {
            e.preventDefault();
            props.run("Hiring-team member added.", () =>
              recruitmentApi.addTeamMember(props.orgId, selectedJob, {
                userId: teamUserId || props.members[0].userId,
                teamRole, canViewDocuments: canViewDocs,
              }));
          }}>
            <select aria-label="Team member" className={`${inputCls} w-auto`}
              value={teamUserId || props.members[0]?.userId || ""}
              onChange={(e) => setTeamUserId(e.target.value)}>
              {props.members.filter((m) => m.status === "active").map((m) => (
                <option key={m.id} value={m.userId}>{m.name} ({m.role})</option>
              ))}
            </select>
            <select aria-label="Team role" className={`${inputCls} w-auto`} value={teamRole}
              onChange={(e) => setTeamRole(e.target.value)}>
              {["lead", "recruiter", "hiring_manager", "interviewer", "viewer"].map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={canViewDocs} onChange={(e) => setCanViewDocs(e.target.checked)} />
              Can view candidate documents
            </label>
            <button className={btnPrimary}>Add to Job Team</button>
          </form>
        ) : null}
      </article>
    </div>
  );
}

function AnalyticsSection({ orgId, range, setRange }: {
  orgId: string; range: string; setRange: (r: string) => void;
}) {
  const query = useQuery({
    queryKey: ["org-analytics", orgId, range],
    queryFn: () => recruitmentApi.analytics(orgId, range),
    retry: false,
  });
  const m = query.data?.item;
  const maxWeekly = useMemo(() => Math.max(1, ...(m?.weekly.map((w) => w.submitted) ?? [1])), [m]);
  if (query.isLoading) return <LoadingState label="analytics" />;
  if (query.error || !m)
    return <article className={cardCls}><p className="text-sm text-muted">Analytics are not available to your role.</p></article>;
  return (
    <div className="space-y-4">
      <article className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold">Reports &amp; Analytics</h2>
          <select aria-label="Analytics range" className={`${inputCls} w-auto`} value={range}
            onChange={(e) => setRange(e.target.value)}>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="all">All time</option>
          </select>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Applications" value={m.totalApplications} />
          <MetricCard label="Hired" value={m.hired} hint={m.medianTimeToHireDays !== null ? `Median time-to-hire ${m.medianTimeToHireDays} days` : "No hires yet"} />
          <MetricCard label="Offer Acceptance"
            value={m.offerAcceptance.percent !== null ? `${m.offerAcceptance.percent}%` : "—"}
            hint={`${m.offerAcceptance.numerator}/${m.offerAcceptance.denominator} sent offers`} />
          <MetricCard label="Rejection Rate"
            value={m.rejectionRate.percent !== null ? `${m.rejectionRate.percent}%` : "—"}
            hint={`${m.rejectionRate.numerator}/${m.rejectionRate.denominator} applications`} />
        </div>
        <h3 className="mt-6 font-display font-bold">Stage Conversion</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-border">
              <th className="py-2 pr-4">Stage</th><th className="py-2 pr-4">Reached</th><th className="py-2">From previous</th>
            </tr></thead>
            <tbody>
              {m.conversions.map((c) => (
                <tr key={c.stageKey} className="border-b border-border">
                  <td className="py-2 pr-4">{c.label}</td>
                  <td className="py-2 pr-4">{c.reached}</td>
                  <td className="py-2">
                    {c.fromPrevious
                      ? c.fromPrevious.percent !== null
                        ? `${c.fromPrevious.percent}% (${c.fromPrevious.numerator}/${c.fromPrevious.denominator})`
                        : "— (no denominator)"
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="mt-6 font-display font-bold">Application Volume (weekly)</h3>
        <div className="mt-3 flex items-end gap-2" aria-label="Weekly application volume">
          {m.weekly.map((w) => (
            <div key={w.weekStart} className="flex flex-1 flex-col items-center gap-1">
              <div className="w-full rounded-t bg-primary-filled"
                style={{ height: `${Math.max(4, (w.submitted / maxWeekly) * 96)}px` }}
                title={`${w.weekStart}: ${w.submitted}`} />
              <span className="text-[10px] text-muted">{w.submitted}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 space-y-1 text-xs text-muted">
          {Object.entries(m.definitions).map(([k, v]) => (
            <p key={k}><strong>{k}:</strong> {v}</p>
          ))}
          <p>Missing data shows as —, never as a fabricated number. No protected-attribute breakdowns are computed.</p>
        </div>
      </article>
    </div>
  );
}

function CompanyProfile({ org, canManage, run }: {
  org: OrgDto; canManage: boolean;
  run: (label: string, fn: () => Promise<unknown>) => void;
}) {
  const [form, setForm] = useState({
    name: org.name, description: org.description, industry: org.industry,
    sizeLabel: org.sizeLabel, headquarters: org.headquarters,
    websiteUrl: org.websiteUrl ?? "",
  });
  useEffect(() => {
    setForm({
      name: org.name, description: org.description, industry: org.industry,
      sizeLabel: org.sizeLabel, headquarters: org.headquarters,
      websiteUrl: org.websiteUrl ?? "",
    });
  }, [org]);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <article className={cardCls}>
      <h2 className="font-display font-bold">Company Profile</h2>
      <p className="text-sm text-muted">
        Public company page: /companies/{org.slug} · Verification: {org.verification}
        {org.isDemo ? " · Demo company (fictional)" : ""}
      </p>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
        e.preventDefault();
        run("Company profile saved.", () => recruitmentApi.updateOrganization(org.id, {
          ...form, websiteUrl: form.websiteUrl || null,
        }));
      }}>
        <input aria-label="Company name" className={inputCls} value={form.name}
          disabled={!canManage} onChange={(e) => set("name", e.target.value)} />
        <input aria-label="Industry" className={inputCls} value={form.industry}
          disabled={!canManage} onChange={(e) => set("industry", e.target.value)} />
        <input aria-label="Company size" className={inputCls} value={form.sizeLabel}
          disabled={!canManage} placeholder="Size (e.g. 11-50)" onChange={(e) => set("sizeLabel", e.target.value)} />
        <input aria-label="Headquarters" className={inputCls} value={form.headquarters}
          disabled={!canManage} onChange={(e) => set("headquarters", e.target.value)} />
        <input aria-label="Website" className={`${inputCls} sm:col-span-2`} value={form.websiteUrl}
          disabled={!canManage} placeholder="https://…" onChange={(e) => set("websiteUrl", e.target.value)} />
        <textarea aria-label="Description" className={`${inputCls} sm:col-span-2`} value={form.description}
          disabled={!canManage} onChange={(e) => set("description", e.target.value)} />
        {canManage ? <button className={btnPrimary}>Save Profile</button> : null}
      </form>
      {canManage && !org.verified ? (
        <button className={`${btnGhost} mt-3`} onClick={() =>
          run("Verification requested. Platform admins decide verification.", () =>
            recruitmentApi.verificationRequest(org.id))}>
          Request Platform Verification
        </button>
      ) : null}
      {org.verified ? <p className="mt-3 text-sm font-semibold text-success-strong">Platform-verified organization.</p> : null}
    </article>
  );
}
