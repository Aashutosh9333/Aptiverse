"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import {
  STATUS_LABELS, applicationsApi, formatSalary, jobsApi,
  type ApplicationDto, type JobDto,
} from "@/features/career/shared/jobs.api";

// P21 Job Details + Application Wizard — real data (B05).
// Explicit actions only: draft creation, document upload, evidence/project
// selection and submission all require candidate clicks; nothing is
// auto-shared or auto-applied. Demo vacancies are labelled fictional.
export function JobApplicationPage({ jobId }: { jobId: string }) {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState("");
  const [draft, setDraft] = useState<ApplicationDto | null>(null);
  const [form, setForm] = useState({
    fullName: "", email: "", phone: "", location: "", coverLetter: "",
    includePortfolio: false, consentShare: false,
  });
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [documentIds, setDocumentIds] = useState<string[]>([]);
  const [evidenceIds, setEvidenceIds] = useState<string[]>([]);
  const [projectIds, setProjectIds] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const jobQuery = useQuery({ queryKey: ["job", jobId], queryFn: () => jobsApi.get(jobId), retry: false });
  const job: JobDto | undefined = jobQuery.data?.item;
  const matchQuery = useQuery({
    queryKey: ["job-match", jobId], queryFn: () => jobsApi.match(jobId),
    enabled: Boolean(job), retry: false,
  });
  const relatedQuery = useQuery({
    queryKey: ["job-related", jobId], queryFn: () => jobsApi.related(jobId), enabled: Boolean(job),
  });
  const documentsQuery = useQuery({
    queryKey: ["my-documents"], queryFn: applicationsApi.documents,
    enabled: Boolean(draft), retry: false,
  });
  const optionsQuery = useQuery({
    queryKey: ["application-options"], queryFn: applicationsApi.options,
    enabled: Boolean(draft), retry: false,
  });

  useEffect(() => {
    if (!draft?.candidate) return;
    setForm({
      fullName: draft.candidate.fullName, email: draft.candidate.email,
      phone: draft.candidate.phone, location: draft.candidate.location,
      coverLetter: draft.candidate.coverLetter,
      includePortfolio: draft.candidate.includePortfolio,
      consentShare: draft.candidate.consentShare,
    });
    setDocumentIds((draft.documents ?? []).map((d) => d.id));
    setEvidenceIds((draft.evidenceSelections ?? []).filter((s) => s.kind === "evidence").map((s) => s.evidenceId ?? ""));
    setProjectIds((draft.evidenceSelections ?? []).filter((s) => s.kind === "project").map((s) => s.projectEnrollmentId ?? ""));
    const initial: Record<string, unknown> = {};
    for (const a of draft.answers ?? []) if (a.questionId) initial[a.questionId] = a.value;
    setAnswers(initial);
  }, [draft?.id]);

  const draftMutation = useMutation({
    mutationFn: () => applicationsApi.draft(jobId),
    onSuccess: ({ item, existing }) => {
      setDraft(item);
      setMsg(existing
        ? item.status === "DRAFT" ? "Resumed your private draft." : `You already applied — status: ${STATUS_LABELS[item.status] ?? item.status}.`
        : "Private draft created. Recruiters cannot see drafts.");
    },
    onError: (err) => setMsg(err instanceof ApiError && err.status === 401
      ? "Sign in to apply. No sample application is created."
      : err instanceof Error ? err.message : "Could not start application."),
  });
  const payload = useMemo(() => ({
    ...form, documentIds, evidenceIds, projectEnrollmentIds: projectIds,
    answers: Object.entries(answers).map(([questionId, value]) => ({ questionId, value })),
  }), [form, documentIds, evidenceIds, projectIds, answers]);
  const saveMutation = useMutation({
    mutationFn: () => applicationsApi.updateDraft(draft!.id, payload),
    onSuccess: ({ item }) => { setDraft(item); setMsg("Draft saved privately."); },
    onError: (err) => setMsg(err instanceof Error ? err.message : "Could not save draft."),
  });
  const submitMutation = useMutation({
    mutationFn: async () => {
      await applicationsApi.updateDraft(draft!.id, payload);
      return applicationsApi.submit(draft!.id, `submit-${draft!.id}-${draft!.version}`);
    },
    onSuccess: ({ item }) => {
      setDraft(item); setSubmitted(true);
      setMsg("Application submitted. Track it in My Applications.");
      void queryClient.invalidateQueries({ queryKey: ["my-applications"] });
      void queryClient.invalidateQueries({ queryKey: ["job", jobId] });
    },
    onError: (err) => setMsg(err instanceof Error ? err.message : "Submission failed — your draft is preserved."),
  });
  const uploadMutation = useMutation({
    mutationFn: ({ kind, file }: { kind: string; file: File }) => applicationsApi.uploadDocument(kind, file),
    onSuccess: ({ item }) => {
      setDocumentIds((ids) => [...new Set([...ids, item.id])]);
      setMsg(`Uploaded ${item.fileName}. It is attached only when you save/submit.`);
      void queryClient.invalidateQueries({ queryKey: ["my-documents"] });
    },
    onError: (err) => setMsg(err instanceof Error ? err.message : "Upload failed."),
  });

  if (jobQuery.isLoading) return <p className="text-sm text-muted">Loading job…</p>;
  if (jobQuery.error || !job) {
    const notFound = jobQuery.error instanceof ApiError && jobQuery.error.status === 404;
    return (
      <section className="mx-auto max-w-[1280px] rounded-2xl border border-border bg-surface p-6">
        <h1 className="font-display text-2xl font-bold">{notFound ? "Job not found" : "Could not load this job"}</h1>
        <p className="mt-1 text-sm text-muted">
          {notFound ? "It may be a draft, archived, or the link is wrong." : jobQuery.error instanceof Error ? jobQuery.error.message : "Network error."}
        </p>
        <Link href="/jobs" className="mt-4 inline-block rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">Back to Job Board</Link>
      </section>
    );
  }
  const match = matchQuery.data?.item;
  const matchUnauthorized = matchQuery.error instanceof ApiError && matchQuery.error.status === 401;
  const alreadyApplied = job.myApplication && job.myApplication.status !== "DRAFT";

  return (
    <div className="mx-auto max-w-[1280px] space-y-4">
      <Link href="/jobs" className="text-sm font-semibold text-primary-strong">← Job Board</Link>
      {msg ? <p role="status" className="text-sm font-medium text-primary-strong">{msg}</p> : null}
      <header className="rounded-2xl border border-border bg-surface p-5">
        <h1 className="font-display text-3xl font-bold">{job.title}</h1>
        <p className="text-sm text-muted">
          {job.organization.name}{job.organization.verified ? " · Verified organization" : " · Organization not platform-verified"}
          {" · "}{job.location} · {job.workplaceType} · {job.employmentType}
        </p>
        {job.demoLabel ? <p className="mt-2 rounded-[10px] bg-warning-soft p-2 text-sm">{job.demoLabel}</p> : null}
        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          <span><b>{formatSalary(job)}</b></span>
          <span>{job.experience.minYears}{job.experience.maxYears != null ? `–${job.experience.maxYears}` : "+"} years experience</span>
          <span>{job.positions} position(s)</span>
          {job.deadlineAt ? <span>Deadline {new Date(job.deadlineAt).toLocaleDateString()}</span> : null}
          <span>Status: {job.availability}</span>
        </div>
        {!job.acceptingApplications ? (
          <p className="mt-3 rounded-[10px] bg-warning-soft p-3 text-sm">
            This job is {job.availability} and is not accepting applications. Existing applications remain accessible in My Applications.
          </p>
        ) : null}
        {alreadyApplied ? (
          <p className="mt-3 rounded-[10px] border border-border p-3 text-sm">
            You already applied — status: <b>{STATUS_LABELS[job.myApplication!.status] ?? job.myApplication!.status}</b>.{" "}
            <Link href="/applications" className="font-semibold text-primary-strong">Track application</Link>
          </p>
        ) : null}
        {job.applicationMethod === "external" && job.acceptingApplications ? (
          <p className="mt-3 rounded-[10px] bg-warning-soft p-3 text-sm">
            <b>External application:</b> this employer accepts applications on their own site.{" "}
            {job.externalUrl ? <a href={job.externalUrl} target="_blank" rel="noreferrer" className="font-semibold underline">Open employer site</a> : null}
            {" "}Aptiverse does not submit it for you; you can track it in My Applications.
          </p>
        ) : null}
      </header>

      <div className="grid items-start gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-display text-xl font-bold">About the role</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm">{job.description}</p>
            {job.responsibilities.length ? <>
              <h3 className="mt-4 font-display font-bold">Responsibilities</h3>
              <ul className="mt-1 list-disc pl-5 text-sm">{job.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul>
            </> : null}
            {job.requirements.length ? <>
              <h3 className="mt-4 font-display font-bold">Requirements</h3>
              <ul className="mt-1 list-disc pl-5 text-sm">{job.requirements.map((r) => <li key={r}>{r}</li>)}</ul>
            </> : null}
            {job.benefits.length ? <>
              <h3 className="mt-4 font-display font-bold">Benefits</h3>
              <ul className="mt-1 list-disc pl-5 text-sm">{job.benefits.map((r) => <li key={r}>{r}</li>)}</ul>
            </> : null}
            <h3 className="mt-4 font-display font-bold">Skills</h3>
            <p className="text-sm">Required: {job.skills.required.join(", ") || "—"}</p>
            <p className="text-sm">Preferred: {job.skills.preferred.join(", ") || "—"}</p>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-display text-xl font-bold">Company</h2>
            <p className="mt-1 text-sm">{job.organization.description || "No company description provided."}</p>
            <p className="mt-1 text-sm text-muted">
              {job.organization.industry} · {job.organization.sizeLabel} · {job.organization.headquarters}
            </p>
            <Link href={`/jobs?q=${encodeURIComponent(job.organization.name)}`} className="mt-2 inline-block text-sm font-semibold text-primary-strong">
              More jobs at {job.organization.name}
            </Link>
          </section>

          {(relatedQuery.data?.items ?? []).length ? (
            <section className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="font-display text-xl font-bold">Related jobs</h2>
              <ul className="mt-2 space-y-2 text-sm">
                {relatedQuery.data!.items.map((r) => (
                  <li key={r.id}><Link href={`/jobs/${r.id}`} className="font-semibold text-primary-strong">{r.title}</Link> — {r.organization.name} · {r.location}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {draft && draft.status === "DRAFT" && !submitted ? (
            <section className="rounded-2xl border border-border bg-surface p-5" aria-label="Application form">
              <h2 className="font-display text-xl font-bold">Your application (private draft)</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {(["fullName", "email", "phone", "location"] as const).map((field) => (
                  <label key={field} className="text-sm font-semibold capitalize">
                    {field.replace(/([A-Z])/g, " $1")}
                    <input value={form[field]} onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                      className="mt-1 w-full rounded-[10px] border border-border bg-surface px-3 py-2 font-normal" />
                  </label>
                ))}
              </div>
              <label className="mt-3 block text-sm font-semibold">Cover letter
                <textarea value={form.coverLetter} onChange={(e) => setForm({ ...form, coverLetter: e.target.value })} rows={5}
                  className="mt-1 w-full rounded-[10px] border border-border bg-surface px-3 py-2 font-normal" />
              </label>

              <h3 className="mt-5 font-display font-bold">Documents</h3>
              <p className="text-sm text-muted">PDF/DOC/DOCX/TXT/PNG/JPG up to 5 MB. Private until you submit; downloads use short-lived signed links.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["resume", "cover_letter", "supporting"] as const).map((kind) => (
                  <label key={kind} className="cursor-pointer rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">
                    Upload {kind.replace("_", " ")}
                    <input type="file" className="hidden" onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadMutation.mutate({ kind, file });
                    }} />
                  </label>
                ))}
              </div>
              <ul className="mt-2 space-y-1 text-sm">
                {(documentsQuery.data?.items ?? []).map((d) => (
                  <li key={d.id}>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={documentIds.includes(d.id)}
                        onChange={(e) => setDocumentIds(e.target.checked ? [...documentIds, d.id] : documentIds.filter((id) => id !== d.id))} />
                      {d.fileName} ({d.kind}, {Math.ceil(d.sizeBytes / 1024)} KB)
                    </label>
                  </li>
                ))}
              </ul>
              {documentsQuery.data?.portfolioResumeMediaId
                ? <p className="mt-1 text-xs text-muted">A portfolio resume exists on your profile; upload/attach a document here to include it with this application.</p>
                : null}

              <h3 className="mt-5 font-display font-bold">Portfolio, projects & evidence (explicit selection)</h3>
              <label className="mt-1 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.includePortfolio}
                  onChange={(e) => setForm({ ...form, includePortfolio: e.target.checked })} />
                Include my portfolio profile snapshot
              </label>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-sm font-semibold">Evidence</p>
                  {(optionsQuery.data?.evidence ?? []).length === 0
                    ? <p className="text-sm text-muted">No evidence records yet.</p>
                    : optionsQuery.data!.evidence.map((e) => (
                      <label key={e.id} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" disabled={!e.eligible} checked={evidenceIds.includes(e.id)}
                          onChange={(ev) => setEvidenceIds(ev.target.checked ? [...evidenceIds, e.id] : evidenceIds.filter((id) => id !== e.id))} />
                        Evidence {e.id.slice(0, 12)} — {e.criteriaPassed}/{e.criteriaTotal ?? "?"} criteria{e.shareRevoked ? " (revoked, cannot share)" : ""}
                      </label>
                    ))}
                </div>
                <div>
                  <p className="text-sm font-semibold">Projects</p>
                  {(optionsQuery.data?.projects ?? []).length === 0
                    ? <p className="text-sm text-muted">No project enrollments yet.</p>
                    : optionsQuery.data!.projects.map((p) => (
                      <label key={p.id} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={projectIds.includes(p.id)}
                          onChange={(ev) => setProjectIds(ev.target.checked ? [...projectIds, p.id] : projectIds.filter((id) => id !== p.id))} />
                        {p.title} ({p.status})
                      </label>
                    ))}
                </div>
              </div>
              <p className="mt-1 text-xs text-muted">Only selected items are shared. Revoked evidence stops being displayable even after submission.</p>

              {(job.screeningQuestions ?? []).length ? <>
                <h3 className="mt-5 font-display font-bold">Screening questions</h3>
                <div className="mt-2 space-y-3">
                  {job.screeningQuestions!.map((q) => (
                    <div key={q.id} className="text-sm">
                      <p className="font-semibold">{q.prompt}{q.required ? " *" : ""}</p>
                      {q.type === "yes_no" ? (
                        <select aria-label={q.prompt} value={answers[q.id] === undefined ? "" : String(answers[q.id])}
                          onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value === "" ? undefined : e.target.value === "true" })}
                          className="mt-1 rounded-[10px] border border-border bg-surface px-3 py-2">
                          <option value="">Select</option><option value="true">Yes</option><option value="false">No</option>
                        </select>
                      ) : q.type === "single_choice" ? (
                        <select aria-label={q.prompt} value={String(answers[q.id] ?? "")}
                          onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                          className="mt-1 rounded-[10px] border border-border bg-surface px-3 py-2">
                          <option value="">Select</option>
                          {(q.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
                        </select>
                      ) : q.type === "multi_choice" ? (
                        <div className="mt-1 space-y-1">
                          {(q.options ?? []).map((o) => {
                            const current = Array.isArray(answers[q.id]) ? (answers[q.id] as string[]) : [];
                            return (
                              <label key={o} className="flex items-center gap-2">
                                <input type="checkbox" checked={current.includes(o)}
                                  onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.checked ? [...current, o] : current.filter((v) => v !== o) })} />
                                {o}
                              </label>
                            );
                          })}
                        </div>
                      ) : q.type === "long_text" ? (
                        <textarea aria-label={q.prompt} rows={4} value={String(answers[q.id] ?? "")}
                          onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                          className="mt-1 w-full rounded-[10px] border border-border bg-surface px-3 py-2" />
                      ) : (
                        <input aria-label={q.prompt} type={q.type === "numeric" ? "number" : q.type === "url" ? "url" : "text"}
                          value={String(answers[q.id] ?? "")}
                          onChange={(e) => setAnswers({ ...answers, [q.id]: q.type === "numeric" ? Number(e.target.value) : e.target.value })}
                          className="mt-1 w-full rounded-[10px] border border-border bg-surface px-3 py-2" />
                      )}
                    </div>
                  ))}
                </div>
              </> : null}

              <label className="mt-5 flex items-start gap-2 text-sm">
                <input type="checkbox" checked={form.consentShare}
                  onChange={(e) => setForm({ ...form, consentShare: e.target.checked })} />
                I consent to sharing this application, selected documents/portfolio/evidence and answers with {job.organization.name}.
              </label>
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}
                  className="rounded-[10px] border border-border px-4 py-2 text-sm font-semibold disabled:opacity-50">Save draft</button>
                <button onClick={() => submitMutation.mutate()} disabled={submitMutation.isPending || !form.consentShare}
                  className="rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  {submitMutation.isPending ? "Submitting…" : "Submit application"}
                </button>
              </div>
            </section>
          ) : null}
          {submitted ? (
            <section className="rounded-2xl border border-border bg-surface p-5 text-sm">
              <h2 className="font-display text-xl font-bold">Application submitted</h2>
              <p className="mt-1 text-muted">A snapshot of what you shared was stored. Track status and interviews in My Applications.</p>
              <Link href="/applications" className="mt-3 inline-block rounded-[10px] bg-primary-filled px-4 py-2 font-semibold text-white">My Applications</Link>
            </section>
          ) : null}
        </div>

        <aside className="space-y-4 xl:sticky xl:top-4">
          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-display text-lg font-bold">Skill alignment</h2>
            {matchUnauthorized ? (
              <p className="mt-1 text-sm text-muted">Sign in to see your represented-skill coverage and gaps.</p>
            ) : match ? (
              <>
                <p className="mt-1 text-3xl font-bold">{match.coveragePercent ?? "—"}%</p>
                <p className="text-xs text-muted">{match.methodology}</p>
                <p className="mt-1 text-xs text-muted">{match.disclaimer}</p>
                <ul className="mt-3 space-y-1 text-sm">
                  {[...match.required.skills, ...match.preferred.skills].map((s) => (
                    <li key={`${s.kind}-${s.name}`}>
                      <b>{s.name}</b> ({s.kind}) — {s.representation === "not-represented" ? "not represented on Aptiverse" : s.verificationLabel}
                      {s.evidenceIds.length ? ` · ${s.evidenceIds.length} evidence record(s)` : ""}
                    </li>
                  ))}
                </ul>
                {match.gaps.length ? (
                  <>
                    <h3 className="mt-3 font-display font-bold">Skill gaps to work on</h3>
                    <ul className="mt-1 list-disc pl-5 text-sm">
                      {match.gaps.map((g) => <li key={g.name}>{g.suggestion}</li>)}
                    </ul>
                  </>
                ) : null}
              </>
            ) : <p className="mt-1 text-sm text-muted">Loading alignment…</p>}
          </section>
          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-display text-lg font-bold">Apply</h2>
            {job.applicationMethod === "external" ? (
              <p className="mt-1 text-sm text-muted">External application — Aptiverse will not submit it for you.</p>
            ) : alreadyApplied ? (
              <p className="mt-1 text-sm text-muted">Already applied. Duplicate applications are prevented.</p>
            ) : !job.acceptingApplications ? (
              <p className="mt-1 text-sm text-muted">Not accepting applications ({job.availability}).</p>
            ) : draft ? (
              <p className="mt-1 text-sm text-muted">Draft in progress below. Nothing is shared until you submit with consent.</p>
            ) : (
              <button onClick={() => draftMutation.mutate()} disabled={draftMutation.isPending}
                className="mt-2 rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                Start application
              </button>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
