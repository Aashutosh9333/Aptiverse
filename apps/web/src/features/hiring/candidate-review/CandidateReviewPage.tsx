"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { STAGE_LABELS, formatMoney, recruitmentApi } from "../recruitment.api";
import { OpenConversationButton } from "@/features/communication/inbox/components/OpenConversationButton";
import {
  ErrorState, LoadingState, StageBadge, btnGhost, btnPrimary, cardCls,
  formatDate, formatDateTime, inputCls,
} from "../recruitment-ui";

// P25 Candidate Review — real application review (B06). Snapshot vs current
// profile, secure documents, scorecards, notes/tags, interviews/feedback,
// decisions and offers. Explicit confirmation for reject/offer/hire.
const TABS = ["Overview", "Application", "Resume", "Evidence", "Skills", "Interviews", "Scorecards", "Activity"] as const;
const REJECTION_REASONS = [
  "role_filled", "skills_mismatch", "experience_mismatch", "assessment",
  "interview", "compensation", "location", "other",
];

type Detail = {
  id: string; version: number; candidateName: string; email: string | null;
  status: string; stageKey: string; stageLabel: string;
  submittedAt: string | null; canViewDocuments?: boolean;
  limited?: boolean;
  assignedTo: { id: string; name: string } | null;
  tags: { id: string; name: string }[];
  job: { id: string; title: string; organizationId: string; status: string; positions: number; isDemo?: boolean };
  candidate?: {
    fullName: string; email: string; phone: string; location: string;
    coverLetter: string; links: unknown; includePortfolio: boolean;
  };
  snapshot?: {
    createdAt: string;
    data: {
      submittedAt?: string;
      candidate?: { fullName: string; email: string; phone: string; location: string; coverLetter: string; links: unknown };
      profile?: { handle: string; headline: string; summary: string; location: string } | null;
      portfolioIncluded?: boolean; portfolioStatus?: string | null; note?: string;
      projects?: { id: string; title: string; status: string }[];
    };
  } | null;
  currentProfile?: {
    profile: { handle: string; headline: string; summary: string; location: string; visibility: string } | null;
    portfolioStatus: string | null; note: string;
  } | null;
  answers?: { id: string; prompt: string; type: string; value: unknown }[];
  documents?: {
    id: string; kind: string; fileName: string; mimeType: string;
    sizeBytes: number; createdAt: string; canDownload: boolean;
  }[];
  evidenceSelections?: {
    id: string; kind: string; evidenceId: string | null;
    projectEnrollmentId: string | null;
    snapshotData: { criteriaPassed?: number; criteriaTotal?: number; title?: string; status?: string } | null;
    live: { shareRevoked: boolean; visibility: string; criteriaPassed: number; criteriaTotal: number; validity: string } | null;
  }[];
  stageHistory?: { id: string; fromStageKey: string | null; toStageKey: string; createdAt: string }[];
  statusHistory?: { id: string; fromStatus: string | null; toStatus: string; createdAt: string }[];
  notes?: {
    id: string; body: string; visibility: string; authorId: string;
    author: { id: string; name: string }; createdAt: string;
  }[];
  evaluations?: {
    id: string; status: string; recommendation: string | null;
    overallScore: number | null; summary: string; strengths: string;
    concerns: string; clarification: string; evaluatorId: string;
    evaluator: { id: string; name: string }; version: number;
    submittedAt: string | null;
    results: { criterionName: string; score: number; maxScore: number; comment: string }[];
  }[];
  interviews?: {
    id: string; title: string; kind: string; type: string; status: string;
    scheduledAt: string; timezone: string; durationMinutes: number;
    location: string | null; meetingUrl: string | null;
    participants: { id: string; userId: string; user: { id: string; name: string } }[];
    feedback: {
      id: string; authorId: string; status: string;
      recommendation: string | null; rating: number | null;
      strengths: string; concerns: string; notes: string;
      author: { id: string; name: string };
    }[];
  }[];
  offers?: {
    id: string; status: string; currentRevision: number; expiresAt: string | null;
    revisions: {
      revisionNumber: number; title: string; location: string;
      compensationAmount: number; currency: string; compensationPeriod: string;
      startDate: string | null; terms: string; status: string;
    }[];
  }[];
  informationRequests?: {
    id: string; message: string; status: string; response: string | null;
    createdAt: string;
  }[];
};

export function CandidateReviewPage({ applicationId }: { applicationId: string }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [orgId, setOrgId] = useState("");
  const [msg, setMsg] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [noteVisibility, setNoteVisibility] = useState("team");
  const [tagName, setTagName] = useState("");
  const [rejectReason, setRejectReason] = useState("skills_mismatch");
  const [infoMessage, setInfoMessage] = useState("");
  const [scores, setScores] = useState<Record<string, number>>({});
  const [recommendation, setRecommendation] = useState("yes");
  const [evalSummary, setEvalSummary] = useState("");
  const [evalStrengths, setEvalStrengths] = useState("");
  const [evalConcerns, setEvalConcerns] = useState("");
  const [interviewForm, setInterviewForm] = useState({
    kind: "technical", type: "video", when: "", timezone: "Asia/Kolkata",
    durationMinutes: "60", meetingUrl: "", location: "", instructions: "",
    participants: [] as string[],
  });
  const [feedback, setFeedback] = useState<Record<string, {
    recommendation: string; strengths: string; concerns: string; summary: string;
  }>>({});
  const [offerForm, setOfferForm] = useState({
    compensationAmount: "", currency: "INR", compensationPeriod: "year",
    jobTitle: "", location: "", startDate: "", terms: "", expiresAt: "",
  });
  const [resumeUrl, setResumeUrl] = useState("");

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("org");
    if (param) setOrgId(param);
  }, []);

  const orgsQuery = useQuery({
    queryKey: ["my-organizations"], queryFn: recruitmentApi.myOrganizations, retry: false,
  });
  const orgs = orgsQuery.data?.items ?? [];
  const resolveQuery = useQuery({
    queryKey: ["resolve-application-org", applicationId, orgs.map((o) => o.id).join(",")],
    enabled: !orgId && orgs.length > 0,
    retry: false,
    queryFn: async () => {
      for (const org of orgs) {
        try {
          await recruitmentApi.candidate(org.id, applicationId);
          return org.id;
        } catch { /* not this org / not scoped */ }
      }
      return "";
    },
  });
  const activeOrgId = orgId || resolveQuery.data || "";
  const org = orgs.find((o) => o.id === activeOrgId);
  const can = (permission: string) =>
    org?.permissions?.some((p) => p.permission === permission && p.grant !== "no") ?? false;

  const detailQuery = useQuery({
    queryKey: ["candidate-detail", activeOrgId, applicationId],
    queryFn: () => recruitmentApi.candidate(activeOrgId, applicationId),
    enabled: Boolean(activeOrgId), retry: false,
  });
  const detail = detailQuery.data?.item as unknown as Detail | undefined;

  const criteriaQuery = useQuery({
    queryKey: ["criteria", activeOrgId, detail?.job.id],
    queryFn: () => recruitmentApi.criteria(activeOrgId, detail!.job.id),
    enabled: Boolean(activeOrgId && detail?.job.id) && tab === "Scorecards",
    retry: false,
  });
  const teamQuery = useQuery({
    queryKey: ["job-team", activeOrgId, detail?.job.id],
    queryFn: () => recruitmentApi.team(activeOrgId, detail!.job.id),
    enabled: Boolean(activeOrgId && detail?.job.id), retry: false,
  });
  const membersQuery = useQuery({
    queryKey: ["org-members", activeOrgId],
    queryFn: () => recruitmentApi.members(activeOrgId),
    enabled: Boolean(activeOrgId) && can("members.manage"), retry: false,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["candidate-detail", activeOrgId, applicationId] });
    void queryClient.invalidateQueries({ queryKey: ["pipeline", activeOrgId] });
  };
  const act = useMutation({
    mutationFn: async (fn: () => Promise<unknown>) => fn(),
    onSuccess: () => invalidate(),
    onError: (err) => setMsg(err instanceof Error ? err.message : "Action failed."),
  });
  const run = (label: string, fn: () => Promise<unknown>) =>
    act.mutate(async () => { const r = await fn(); setMsg(label); return r; });

  if (orgsQuery.isLoading || resolveQuery.isLoading)
    return <div className="mx-auto max-w-[1280px]"><LoadingState label="candidate review" /></div>;
  if (orgsQuery.error)
    return <div className="mx-auto max-w-[1280px]"><ErrorState error={orgsQuery.error} title="Candidate Review" /></div>;
  if (!activeOrgId)
    return (
      <div className="mx-auto max-w-[1280px]">
        <ErrorState error={new Error("This application is not accessible with your organization memberships. Cross-organization candidates are never shown.")}
          title="Candidate Review" />
        <Link href="/hire" className={`${btnPrimary} mt-4 inline-block`}>Back to Hiring Workspace</Link>
      </div>
    );
  if (detailQuery.isLoading || !detail)
    return <div className="mx-auto max-w-[1280px]"><LoadingState label="candidate review" /></div>;
  if (detailQuery.error)
    return <div className="mx-auto max-w-[1280px]"><ErrorState error={detailQuery.error} title="Candidate Review" /></div>;

  const terminal = ["HIRED", "REJECTED", "WITHDRAWN"].includes(detail.status);
  const answers = detail.answers ?? [];
  const documents = detail.documents ?? [];
  const evidenceSelections = detail.evidenceSelections ?? [];
  const notes = detail.notes ?? [];
  const evaluations = detail.evaluations ?? [];
  const interviews = detail.interviews ?? [];
  const offers = detail.offers ?? [];
  const informationRequests = detail.informationRequests ?? [];
  const stageHistory = detail.stageHistory ?? [];
  const statusHistory = detail.statusHistory ?? [];
  const myDraft = evaluations.find((e) => e.status === "draft");
  const criteria = criteriaQuery.data?.items ?? [];

  const saveEvaluation = (submit: boolean) => {
    const results = criteria
      .filter((c) => scores[c.id] !== undefined)
      .map((c) => ({
        criterionId: c.id, criterionName: c.name,
        score: scores[c.id], maxScore: c.maxScore ?? 5, comment: "",
      }));
    run(submit ? "Evaluation submitted (immutable)." : "Evaluation draft saved (private to you).", async () => {
      const res = await recruitmentApi.saveEvaluation(activeOrgId, applicationId, {
        recommendation, summary: evalSummary, strengths: evalStrengths,
        concerns: evalConcerns, results,
      }) as { item: { id: string } };
      if (submit) await recruitmentApi.submitEvaluation(activeOrgId, res.item.id);
      return res;
    });
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-4">
      <div>
        <Link href={`/hire/jobs/${detail.job.id}?org=${activeOrgId}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
          <ArrowLeft size={15} /> {detail.job.title} Pipeline
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-tight">{detail.candidateName}</h1>
            <p className="mt-1 text-sm text-muted">
              {detail.job.title} · {org?.name} · Applied {formatDate(detail.submittedAt)}
              {detail.email ? ` · ${detail.email}` : " · Contact hidden for your role"}
              {detail.assignedTo ? ` · Assigned: ${detail.assignedTo.name}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <OpenConversationButton kind="application" id={applicationId} label="Message candidate" />
            <StageBadge label={detail.stageLabel} />
            <StageBadge label={detail.status} />
          </div>
        </div>
      </div>
      {msg ? <p role="status" className="text-sm font-medium text-primary-strong">{msg}</p> : null}
      {detail.limited ? (
        <article className={cardCls}>
          <p className="text-sm text-muted">
            Limited view for your role: summary only, no contact details, documents, notes or evaluations.
          </p>
        </article>
      ) : null}

      <nav className="flex gap-1 overflow-x-auto border-b border-border" aria-label="Candidate sections">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} aria-current={tab === t ? "page" : undefined}
            className={`whitespace-nowrap px-3 py-2.5 text-sm font-semibold ${tab === t ? "border-b-2 border-primary text-primary-strong" : "text-muted hover:text-ink"}`}>
            {t}
          </button>
        ))}
      </nav>

      <div className="grid items-start gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          {tab === "Overview" ? (
            <>
              <article className={cardCls}>
                <h2 className="font-display font-bold">Application Snapshot (at submission)</h2>
                {detail.snapshot ? (
                  <div className="mt-3 space-y-2 text-sm">
                    <p><strong>{detail.snapshot.data.profile?.headline || detail.snapshot.data.candidate?.fullName || "Candidate"}</strong></p>
                    {detail.snapshot.data.profile?.summary ? (
                      <p className="text-muted">{detail.snapshot.data.profile.summary}</p>
                    ) : null}
                    <p className="text-muted">
                      Location: {detail.snapshot.data.candidate?.location || detail.snapshot.data.profile?.location || "—"}
                      {detail.snapshot.data.portfolioIncluded
                        ? ` · Portfolio shared (${detail.snapshot.data.portfolioStatus ?? "status unknown"})`
                        : " · Portfolio not shared"}
                    </p>
                    {(detail.snapshot.data.projects ?? []).map((pr) => (
                      <p key={pr.id} className="text-muted">Project: {pr.title} ({pr.status})</p>
                    ))}
                    <p className="text-xs text-muted">
                      Immutable snapshot submitted {formatDate(detail.snapshot.data.submittedAt ?? detail.snapshot.createdAt)}.
                      {detail.snapshot.data.note ? ` ${detail.snapshot.data.note}` : ""}
                    </p>
                  </div>
                ) : <p className="mt-2 text-sm text-muted">No snapshot available.</p>}
              </article>
              <article className={cardCls}>
                <h2 className="font-display font-bold">Current Profile</h2>
                {detail.currentProfile ? (
                  <div className="mt-3 space-y-2 text-sm">
                    <p><strong>{detail.currentProfile.profile?.headline || "No headline"}</strong>
                      {detail.currentProfile.profile?.handle ? ` · @${detail.currentProfile.profile.handle}` : ""}</p>
                    {detail.currentProfile.profile?.summary ? (
                      <p className="text-muted">{detail.currentProfile.profile.summary}</p>
                    ) : null}
                    <p className="text-muted">{detail.currentProfile.profile?.location}</p>
                    <p className="text-xs text-muted">{detail.currentProfile.note}</p>
                  </div>
                ) : <p className="mt-2 text-sm text-muted">Current profile is not shared with your role.</p>}
              </article>
              <article className={cardCls}>
                <h2 className="font-display font-bold">Cover Letter</h2>
                <p className="mt-2 whitespace-pre-wrap text-sm text-muted">
                  {detail.candidate?.coverLetter || detail.snapshot?.data.candidate?.coverLetter || "No cover letter."}
                </p>
                {detail.candidate?.phone ? (
                  <p className="mt-2 text-sm text-muted">Phone: {detail.candidate.phone}</p>
                ) : null}
              </article>
            </>
          ) : null}

          {tab === "Application" ? (
            <article className={cardCls}>
              <h2 className="font-display font-bold">Screening Answers</h2>
              <div className="mt-4 space-y-4">
                {answers.length === 0
                  ? <p className="text-sm text-muted">No screening questions for this job.</p>
                  : answers.map((a) => (
                    <div key={a.id}>
                      <p className="font-semibold">{a.prompt}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-muted">
                        {a.value === null || a.value === undefined || a.value === ""
                          ? "—" : String(a.value)}
                      </p>
                    </div>
                  ))}
              </div>
              <h3 className="mt-6 font-display font-bold">Information Requests</h3>
              <div className="mt-3 space-y-2">
                {informationRequests.map((r) => (
                  <div key={r.id} className="rounded-xl border border-border p-3 text-sm">
                    <p>{r.message} <span className="text-muted">({r.status} · {formatDate(r.createdAt)})</span></p>
                    {r.response ? <p className="mt-1 text-muted">Candidate: {r.response}</p> : null}
                  </div>
                ))}
                {informationRequests.length === 0
                  ? <p className="text-sm text-muted">None.</p> : null}
              </div>
            </article>
          ) : null}

          {tab === "Resume" ? (
            <article className={cardCls}>
              <h2 className="font-display font-bold">Resume &amp; Documents</h2>
              <p className="text-sm text-muted">
                Private candidate documents. Access uses short-lived signed
                links and is audit-logged. No permanent public URL exists.
              </p>
              {!detail.canViewDocuments ? (
                <p className="mt-3 text-sm text-muted">
                  Your role/team grant does not include candidate documents for this job.
                </p>
              ) : documents.length === 0 ? (
                <p className="mt-3 text-sm text-muted">No documents attached to this application.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {documents.map((d) => (
                    <div key={d.id} className="rounded-xl border border-border p-4">
                      <p className="font-semibold">{d.fileName}</p>
                      <p className="text-sm text-muted">
                        {d.kind} · {d.mimeType} · {Math.round(d.sizeBytes / 1024)} KB · {formatDate(d.createdAt)}
                      </p>
                      <div className="mt-2 flex gap-2">
                        {d.mimeType === "application/pdf" ? (
                          <button className={btnGhost} onClick={() => run("Resume preview link created.", async () => {
                            const res = await recruitmentApi.documentLink(d.id, true);
                            setResumeUrl(res.item.url);
                            return res;
                          })}>Preview PDF</button>
                        ) : null}
                        <button className={btnGhost} onClick={() => run("Download link created.", async () => {
                          const res = await recruitmentApi.documentLink(d.id, false);
                          window.open(res.item.url, "_blank", "noopener");
                          return res;
                        })}>Download</button>
                      </div>
                    </div>
                  ))}
                  {resumeUrl ? (
                    <iframe title="Resume preview" src={resumeUrl}
                      className="h-[640px] w-full rounded-xl border border-border" />
                  ) : null}
                </div>
              )}
            </article>
          ) : null}

          {tab === "Evidence" ? (
            <article className={cardCls}>
              <h2 className="font-display font-bold">Selected Evidence</h2>
              <p className="text-sm text-muted">
                Evidence the candidate selected for this application. Verified
                means platform-verified and not revoked; live revocation
                overrides the submission snapshot.
              </p>
              <div className="mt-4 space-y-3">
                {evidenceSelections.map((e) => (
                  <div key={e.id} className="rounded-xl border border-border p-4">
                    <p className="font-semibold">
                      {e.kind === "project"
                        ? (e.snapshotData?.title ?? "Shared project")
                        : "Selected skill evidence"}
                    </p>
                    <p className="text-sm text-muted">
                      {e.kind}
                      {e.snapshotData?.criteriaTotal !== undefined
                        ? ` · criteria ${e.snapshotData.criteriaPassed ?? 0}/${e.snapshotData.criteriaTotal} at submission`
                        : e.snapshotData?.status ? ` · ${e.snapshotData.status}` : ""}
                      {e.live
                        ? e.live.shareRevoked
                          ? " · Revoked since submission — not currently verified"
                          : ` · Live: ${e.live.validity} (${e.live.criteriaPassed}/${e.live.criteriaTotal} criteria)`
                        : ""}
                    </p>
                  </div>
                ))}
                {evidenceSelections.length === 0
                  ? <p className="text-sm text-muted">No evidence selected for this application.</p> : null}
              </div>
            </article>
          ) : null}

          {tab === "Skills" ? (
            <article className={cardCls}>
              <h2 className="font-display font-bold">Skills &amp; Portfolio</h2>
              <p className="mt-2 text-sm text-muted">
                Represented skills come from the candidate&apos;s selected
                evidence and portfolio. Absence of a represented skill does not
                prove the candidate lacks it — evaluate from the application,
                evidence and interviews.
              </p>
              <div className="mt-4 space-y-2">
                {evidenceSelections.map((e) => (
                  <p key={e.id} className="text-sm">
                    <strong>{e.kind === "project" ? (e.snapshotData?.title ?? "Shared project") : "Skill evidence"}</strong>
                    {" "}· {e.live?.shareRevoked ? "revoked" : e.live ? e.live.validity : e.snapshotData?.status ?? "selected"}
                  </p>
                ))}
                {evidenceSelections.length === 0
                  ? <p className="text-sm text-muted">No represented skills shared with this application.</p> : null}
              </div>
            </article>
          ) : null}

          {tab === "Interviews" ? (
            <div className="space-y-4">
              <article className={cardCls}>
                <h2 className="font-display font-bold">Interviews</h2>
                <div className="mt-4 space-y-4">
                  {interviews.map((i) => {
                    const fb = feedback[i.id] ?? {
                      recommendation: "yes", strengths: "", concerns: "", summary: "",
                    };
                    const setFb = (patch: Partial<typeof fb>) =>
                      setFeedback((prev) => ({ ...prev, [i.id]: { ...fb, ...patch } }));
                    return (
                      <div key={i.id} className="rounded-xl border border-border p-4">
                        <p className="font-semibold">{i.title || i.kind} · {i.status}</p>
                        <p className="text-sm text-muted">
                          {formatDateTime(i.scheduledAt, i.timezone)} · {i.durationMinutes} min · {i.type}
                          {i.participants.length ? ` · ${i.participants.map((p) => p.user.name).join(", ")}` : ""}
                        </p>
                        {i.meetingUrl ? (
                          <p className="text-sm">Meeting: <a className="text-primary" href={i.meetingUrl} target="_blank" rel="noreferrer">{i.meetingUrl}</a></p>
                        ) : null}
                        {i.location ? <p className="text-sm text-muted">Location: {i.location}</p> : null}
                        {can("interviews.schedule") && i.status === "scheduled" ? (
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button className={btnGhost} onClick={() => run("Interview completed. Candidate is not auto-advanced.", () =>
                              recruitmentApi.interviewAction(activeOrgId, i.id, "complete"))}>Complete</button>
                            <button className={btnGhost} onClick={() => run("Marked no-show.", () =>
                              recruitmentApi.interviewAction(activeOrgId, i.id, "no_show"))}>No-show</button>
                            <button className={btnGhost} onClick={() => {
                              if (window.confirm("Cancel this interview?"))
                                run("Interview cancelled.", () =>
                                  recruitmentApi.interviewAction(activeOrgId, i.id, "cancel"));
                            }}>Cancel</button>
                          </div>
                        ) : null}
                        <div className="mt-3 space-y-2">
                          {i.feedback.map((f) => (
                            <div key={f.id} className="rounded-xl bg-pill p-3 text-sm">
                              <p><strong>{f.author.name}</strong> · {f.status} · {f.recommendation ?? "—"}{f.rating ? ` · ${f.rating}/5` : ""}</p>
                              {f.strengths ? <p>Strengths: {f.strengths}</p> : null}
                              {f.concerns ? <p>Concerns: {f.concerns}</p> : null}
                              {f.notes ? <p>{f.notes}</p> : null}
                            </div>
                          ))}
                        </div>
                        {can("evaluations.submit") && i.status !== "cancelled" ? (
                          <form className="mt-3 grid gap-2" onSubmit={(e) => e.preventDefault()}>
                            <select aria-label="Feedback recommendation" className={inputCls}
                              value={fb.recommendation}
                              onChange={(e) => setFb({ recommendation: e.target.value })}>
                              {["strong_yes", "yes", "mixed", "no", "strong_no"].map((r) => (
                                <option key={r} value={r}>{r.replace(/_/g, " ")}</option>
                              ))}
                            </select>
                            <textarea aria-label="Feedback strengths" className={inputCls} placeholder="Strengths"
                              value={fb.strengths} onChange={(e) => setFb({ strengths: e.target.value })} />
                            <textarea aria-label="Feedback concerns" className={inputCls} placeholder="Concerns"
                              value={fb.concerns} onChange={(e) => setFb({ concerns: e.target.value })} />
                            <textarea aria-label="Feedback summary" className={inputCls} placeholder="Summary"
                              value={fb.summary} onChange={(e) => setFb({ summary: e.target.value })} />
                            <div className="flex gap-2">
                              <button className={btnGhost} onClick={() => run("Feedback draft saved (private).", () =>
                                recruitmentApi.saveFeedback(activeOrgId, i.id, {
                                  recommendation: fb.recommendation, strengths: fb.strengths,
                                  concerns: fb.concerns, notes: fb.summary,
                                }))}>
                                Save Draft Feedback
                              </button>
                              <button className={btnPrimary} onClick={() => run("Feedback submitted (immutable).", async () => {
                                const saved = await recruitmentApi.saveFeedback(activeOrgId, i.id, {
                                  recommendation: fb.recommendation, strengths: fb.strengths,
                                  concerns: fb.concerns, notes: fb.summary,
                                });
                                return recruitmentApi.submitFeedback(activeOrgId, saved.item.id);
                              })}>
                                Submit Feedback
                              </button>
                            </div>
                          </form>
                        ) : null}
                      </div>
                    );
                  })}
                  {interviews.length === 0
                    ? <p className="text-sm text-muted">No interviews scheduled yet.</p> : null}
                </div>
              </article>
              {can("interviews.schedule") && !terminal ? (
                <article className={cardCls}>
                  <h2 className="font-display font-bold">Schedule Interview</h2>
                  <p className="text-sm text-muted">
                    No external calendar sync; paste your own meeting link.
                    Conflicts with the candidate/interviewers require confirmation.
                  </p>
                  <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
                    e.preventDefault();
                    if (!interviewForm.when) { setMsg("Choose a date and time."); return; }
                    const body = {
                      kind: interviewForm.kind, type: interviewForm.type,
                      scheduledAt: new Date(interviewForm.when).toISOString(),
                      timezone: interviewForm.timezone,
                      durationMinutes: Number(interviewForm.durationMinutes) || 60,
                      meetingUrl: interviewForm.meetingUrl || null,
                      location: interviewForm.location || null,
                      instructions: interviewForm.instructions,
                      participantIds: interviewForm.participants,
                    };
                    run("Interview scheduled; candidate notified.", async () => {
                      try {
                        return await recruitmentApi.scheduleInterview(activeOrgId, applicationId, body);
                      } catch (err) {
                        if (err instanceof Error && err.message.includes("conflict") &&
                          window.confirm(`${err.message} Schedule anyway?`)) {
                          return recruitmentApi.scheduleInterview(activeOrgId, applicationId,
                            { ...body, confirmConflict: true });
                        }
                        throw err;
                      }
                    });
                  }}>
                    <select aria-label="Interview kind" className={inputCls} value={interviewForm.kind}
                      onChange={(e) => setInterviewForm((f) => ({ ...f, kind: e.target.value }))}>
                      {["screening", "technical", "hr", "panel", "assessment_review", "final"].map((k) => (
                        <option key={k} value={k}>{k.replace(/_/g, " ")}</option>
                      ))}
                    </select>
                    <select aria-label="Interview mode" className={inputCls} value={interviewForm.type}
                      onChange={(e) => setInterviewForm((f) => ({ ...f, type: e.target.value }))}>
                      <option value="video">video</option>
                      <option value="phone">phone</option>
                      <option value="on-site">on-site</option>
                    </select>
                    <input aria-label="Interview date and time" type="datetime-local" required className={inputCls}
                      value={interviewForm.when}
                      onChange={(e) => setInterviewForm((f) => ({ ...f, when: e.target.value }))} />
                    <input aria-label="Timezone" className={inputCls} value={interviewForm.timezone}
                      onChange={(e) => setInterviewForm((f) => ({ ...f, timezone: e.target.value }))} />
                    <input aria-label="Duration minutes" type="number" min={15} max={480} className={inputCls}
                      value={interviewForm.durationMinutes}
                      onChange={(e) => setInterviewForm((f) => ({ ...f, durationMinutes: e.target.value }))} />
                    <input aria-label="Meeting URL" className={inputCls} placeholder="https://meeting link (yours)"
                      value={interviewForm.meetingUrl}
                      onChange={(e) => setInterviewForm((f) => ({ ...f, meetingUrl: e.target.value }))} />
                    <input aria-label="Location" className={inputCls} placeholder="Location (on-site)"
                      value={interviewForm.location}
                      onChange={(e) => setInterviewForm((f) => ({ ...f, location: e.target.value }))} />
                    <textarea aria-label="Candidate instructions" className={inputCls}
                      placeholder="Instructions shown to the candidate"
                      value={interviewForm.instructions}
                      onChange={(e) => setInterviewForm((f) => ({ ...f, instructions: e.target.value }))} />
                    <fieldset className="sm:col-span-2">
                      <legend className="text-sm font-semibold">Interviewers</legend>
                      <div className="mt-2 flex flex-wrap gap-3">
                        {(membersQuery.data?.items ?? teamQuery.data?.items ?? []).map((m) => {
                          const userId = "userId" in m ? m.userId : "";
                          return (
                            <label key={userId} className="flex items-center gap-2 text-sm">
                              <input type="checkbox"
                                checked={interviewForm.participants.includes(userId)}
                                onChange={(e) => setInterviewForm((f) => ({
                                  ...f,
                                  participants: e.target.checked
                                    ? [...f.participants, userId]
                                    : f.participants.filter((p) => p !== userId),
                                }))} />
                              {m.name}
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                    <button className={btnPrimary}>Schedule Interview</button>
                  </form>
                </article>
              ) : null}
            </div>
          ) : null}

          {tab === "Scorecards" ? (
            <div className="space-y-4">
              <article className={cardCls}>
                <h2 className="font-display font-bold">Scorecards</h2>
                <p className="text-sm text-muted">
                  Human evaluations only — submitting never auto-moves or
                  auto-rejects the candidate. Drafts are private; submitted
                  scorecards are immutable.
                </p>
                <div className="mt-4 space-y-3">
                  {evaluations.map((e) => (
                    <div key={e.id} className="rounded-xl border border-border p-4">
                      <p className="font-semibold">
                        {e.evaluator.name} · {e.status} · v{e.version}
                        {e.recommendation ? ` · ${e.recommendation.replace(/_/g, " ")}` : ""}
                        {e.overallScore !== null ? ` · ${e.overallScore}%` : ""}
                      </p>
                      {e.results.map((r) => (
                        <p key={r.criterionName} className="text-sm text-muted">
                          {r.criterionName}: {r.score}/{r.maxScore}{r.comment ? ` — ${r.comment}` : ""}
                        </p>
                      ))}
                      {e.summary ? <p className="mt-2 text-sm">{e.summary}</p> : null}
                      {e.strengths ? <p className="text-sm">Strengths: {e.strengths}</p> : null}
                      {e.concerns ? <p className="text-sm">Concerns: {e.concerns}</p> : null}
                    </div>
                  ))}
                  {evaluations.length === 0
                    ? <p className="text-sm text-muted">No scorecards yet.</p> : null}
                </div>
              </article>
              {can("evaluations.submit") && !terminal ? (
                <article className={cardCls}>
                  <h2 className="font-display font-bold">{myDraft ? "Continue Your Scorecard" : "Your Scorecard"}</h2>
                  <form className="mt-4 grid gap-3" onSubmit={(e) => e.preventDefault()}>
                    {criteria.map((c) => (
                      <label key={c.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
                        <span><strong>{c.name}</strong>
                          <span className="block text-muted">{c.description}</span>
                        </span>
                        <select aria-label={`Score for ${c.name}`} className={`${inputCls} w-auto`}
                          value={scores[c.id] ?? ""}
                          onChange={(e) => setScores((s) => ({ ...s, [c.id]: Number(e.target.value) }))}>
                          <option value="">Not scored</option>
                          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}/5</option>)}
                        </select>
                      </label>
                    ))}
                    <select aria-label="Recommendation" className={inputCls} value={recommendation}
                      onChange={(e) => setRecommendation(e.target.value)}>
                      {["strong_yes", "yes", "mixed", "no", "strong_no"].map((r) => (
                        <option key={r} value={r}>{r.replace(/_/g, " ")}</option>
                      ))}
                    </select>
                    <textarea aria-label="Evaluation summary" className={inputCls} placeholder="Summary"
                      value={evalSummary} onChange={(e) => setEvalSummary(e.target.value)} />
                    <textarea aria-label="Evaluation strengths" className={inputCls} placeholder="Strengths"
                      value={evalStrengths} onChange={(e) => setEvalStrengths(e.target.value)} />
                    <textarea aria-label="Evaluation concerns" className={inputCls} placeholder="Concerns"
                      value={evalConcerns} onChange={(e) => setEvalConcerns(e.target.value)} />
                    <div className="flex gap-2">
                      <button className={btnGhost} onClick={() => saveEvaluation(false)}>Save Draft</button>
                      <button className={btnPrimary} onClick={() => saveEvaluation(true)}>Submit Evaluation</button>
                    </div>
                  </form>
                </article>
              ) : null}
            </div>
          ) : null}

          {tab === "Activity" ? (
            <article className={cardCls}>
              <h2 className="font-display font-bold">Timeline</h2>
              <div className="mt-4 space-y-3">
                {stageHistory.map((h) => (
                  <p key={h.id} className="text-sm">
                    Stage: {h.fromStageKey ? (STAGE_LABELS[h.fromStageKey] ?? h.fromStageKey) : "—"}
                    {" "}→ <strong>{STAGE_LABELS[h.toStageKey] ?? h.toStageKey}</strong>
                    <span className="block text-xs text-muted">{formatDateTime(h.createdAt)}</span>
                  </p>
                ))}
                {statusHistory.map((h) => (
                  <p key={h.id} className="text-sm">
                    Candidate status: {h.fromStatus ?? "—"} → <strong>{h.toStatus}</strong>
                    <span className="block text-xs text-muted">{formatDateTime(h.createdAt)}</span>
                  </p>
                ))}
                {stageHistory.length === 0 && statusHistory.length === 0
                  ? <p className="text-sm text-muted">No recorded movement yet.</p> : null}
              </div>
              <p className="mt-4 text-xs text-muted">
                Internal notes are never shown to the candidate; the candidate
                sees only their application status and interview/offer details.
              </p>
            </article>
          ) : null}
        </div>

        <aside className="space-y-4">
          <article className={cardCls}>
            <h2 className="font-display font-bold">Decision</h2>
            {terminal ? (
              <p className="mt-2 text-sm text-muted">
                This application is {detail.status.toLowerCase()} and cannot move.
              </p>
            ) : can("pipeline.move") ? (
              <div className="mt-3 grid gap-2">
                <button className={btnGhost} onClick={() => run("Candidate shortlisted.", () =>
                  recruitmentApi.decision(activeOrgId, applicationId, { action: "shortlist" }))}>
                  Shortlist
                </button>
                <button className={btnGhost} onClick={() => run("Candidate advanced to next stage.", () =>
                  recruitmentApi.decision(activeOrgId, applicationId, { action: "advance" }))}>
                  Advance Stage
                </button>
                <textarea aria-label="Information request" className={inputCls}
                  placeholder="Ask the candidate for information…"
                  value={infoMessage} onChange={(e) => setInfoMessage(e.target.value)} />
                <button className={btnGhost} disabled={!infoMessage.trim()}
                  onClick={() => run("Information requested from candidate.", async () => {
                    const r = await recruitmentApi.decision(activeOrgId, applicationId,
                      { action: "request_information", message: infoMessage.trim() });
                    setInfoMessage("");
                    return r;
                  })}>
                  Request Information
                </button>
                <select aria-label="Rejection reason" className={inputCls} value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}>
                  {REJECTION_REASONS.map((r) => (
                    <option key={r} value={r}>{r.replace(/_/g, " ")}</option>
                  ))}
                </select>
                <button className={btnGhost}
                  onClick={() => {
                    if (window.confirm(`Reject ${detail.candidateName}? Human decision; candidate notified without internal notes.`))
                      run("Candidate rejected.", () =>
                        recruitmentApi.decision(activeOrgId, applicationId, {
                          action: "reject", confirm: true, rejectionReasonCode: rejectReason,
                        }));
                  }}>
                  Reject Candidate
                </button>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted">Your role cannot move candidates.</p>
            )}
            {can("pipeline.move") && !terminal ? (
              <div className="mt-4">
                <label className="text-sm font-semibold" htmlFor="assignee">Assigned reviewer</label>
                <select id="assignee" className={`${inputCls} mt-1`}
                  value={detail.assignedTo?.id ?? ""}
                  onChange={(e) => run("Reviewer assigned.", () =>
                    recruitmentApi.assign(activeOrgId, applicationId, e.target.value || null))}>
                  <option value="">Unassigned</option>
                  {(membersQuery.data?.items ?? teamQuery.data?.items ?? []).map((m) => {
                    const userId = "userId" in m ? m.userId : "";
                    return <option key={userId} value={userId}>{m.name}</option>;
                  })}
                </select>
              </div>
            ) : null}
          </article>

          <article className={cardCls}>
            <h2 className="font-display font-bold">Tags</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {detail.tags.map((t) => (
                <span key={t.id} className="rounded-full bg-pill px-2.5 py-1 text-xs font-semibold">
                  {t.name}
                  {can("candidates.review") ? (
                    <button aria-label={`Remove tag ${t.name}`} className="ml-1"
                      onClick={() => run("Tag removed.", () =>
                        recruitmentApi.untagCandidate(activeOrgId, applicationId, t.id))}>×</button>
                  ) : null}
                </span>
              ))}
              {detail.tags.length === 0 ? <p className="text-sm text-muted">No tags.</p> : null}
            </div>
            {can("candidates.review") ? (
              <form className="mt-3 flex gap-2" onSubmit={(e) => {
                e.preventDefault();
                run("Tag added.", async () => {
                  const r = await recruitmentApi.addTagByName(activeOrgId, applicationId, tagName.trim());
                  setTagName("");
                  return r;
                });
              }}>
                <input aria-label="New tag" className={inputCls} placeholder="Job-related tag"
                  value={tagName} onChange={(e) => setTagName(e.target.value)} />
                <button className={btnGhost} disabled={!tagName.trim()}>Add</button>
              </form>
            ) : null}
          </article>

          <article className={cardCls}>
            <h2 className="font-display font-bold">Notes</h2>
            <p className="text-sm text-muted">Team notes are shared with reviewers; private notes are author-only. Candidates never see notes.</p>
            <div className="mt-3 space-y-2">
              {notes.map((n) => (
                <div key={n.id} className="rounded-xl border border-border p-3 text-sm">
                  <p className="whitespace-pre-wrap">{n.body}</p>
                  <p className="mt-1 text-xs text-muted">
                    {n.author.name} · {n.visibility} · {formatDateTime(n.createdAt)}
                    <button className="ml-2 font-semibold text-primary"
                      onClick={() => run("Note deleted.", () =>
                        recruitmentApi.deleteNote(activeOrgId, n.id))}>Delete (author only)</button>
                  </p>
                </div>
              ))}
              {notes.length === 0 ? <p className="text-sm text-muted">No notes visible to you.</p> : null}
            </div>
            {can("candidates.review") ? (
              <form className="mt-3 grid gap-2" onSubmit={(e) => {
                e.preventDefault();
                run("Note added.", async () => {
                  const r = await recruitmentApi.addNote(activeOrgId, applicationId, {
                    body: noteBody.trim(), visibility: noteVisibility,
                  });
                  setNoteBody("");
                  return r;
                });
              }}>
                <textarea aria-label="Note" className={inputCls} placeholder="Add a job-related note…"
                  value={noteBody} onChange={(e) => setNoteBody(e.target.value)} />
                <select aria-label="Note visibility" className={inputCls} value={noteVisibility}
                  onChange={(e) => setNoteVisibility(e.target.value)}>
                  <option value="team">Team note</option>
                  <option value="private">Private note (only me)</option>
                </select>
                <button className={btnPrimary} disabled={!noteBody.trim()}>Add Note</button>
              </form>
            ) : null}
          </article>

          <article className={cardCls}>
            <h2 className="font-display font-bold">Offer</h2>
            <p className="text-sm text-muted">
              Draft → approval → sent → candidate response. Acceptance is not
              hiring; Confirm Hiring is separate. No e-signature is claimed.
            </p>
            <div className="mt-3 space-y-3">
              {offers.map((o) => {
                const current = o.revisions.find((r) => r.revisionNumber === o.currentRevision) ?? o.revisions[0];
                return (
                <div key={o.id} className="rounded-xl border border-border p-3">
                  <p className="font-semibold">
                    {current ? formatMoney(current.compensationAmount, current.currency, current.compensationPeriod) : ""}
                  </p>
                  <p className="text-sm text-muted">
                    {current?.title} · {current?.location} · revision {o.currentRevision} · {o.status}
                    {o.expiresAt ? ` · expires ${formatDate(o.expiresAt)}` : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {o.status === "draft" && can("offers.create") ? (
                      <button className={btnGhost} onClick={() => run("Offer submitted for approval.", () =>
                        recruitmentApi.offerAction(activeOrgId, o.id, "submit_approval"))}>Submit for approval</button>
                    ) : null}
                    {o.status === "pending_approval" && can("offers.approve") ? (
                      <button className={btnGhost} onClick={() => run("Offer approved.", () =>
                        recruitmentApi.offerAction(activeOrgId, o.id, "approve"))}>Approve</button>
                    ) : null}
                    {o.status === "approved" && can("offers.create") ? (
                      <button className={btnGhost} onClick={() => {
                        if (window.confirm("Send this offer to the candidate?"))
                          run("Offer sent to candidate.", () =>
                            recruitmentApi.offerAction(activeOrgId, o.id, "send"));
                      }}>Send offer</button>
                    ) : null}
                    {!["accepted", "declined", "withdrawn", "expired"].includes(o.status) && can("offers.create") ? (
                      <button className={btnGhost} onClick={() => {
                        if (window.confirm("Withdraw this offer?"))
                          run("Offer withdrawn.", () =>
                            recruitmentApi.offerAction(activeOrgId, o.id, "withdraw"));
                      }}>Withdraw</button>
                    ) : null}
                    {o.status === "accepted" && can("hiring.confirm") ? (
                      <button className={btnPrimary} onClick={() => {
                        if (window.confirm(`Confirm hiring ${detail.candidateName}? This fills a vacancy.`))
                          run("Hiring confirmed.", () =>
                            recruitmentApi.confirmHiring(activeOrgId, applicationId));
                      }}>Confirm Hiring</button>
                    ) : null}
                  </div>
                </div>
                );
              })}
              {offers.length === 0 ? <p className="text-sm text-muted">No offer yet.</p> : null}
            </div>
            {can("offers.create") && !terminal &&
              !offers.some((o) => ["draft", "pending_approval", "approved", "sent"].includes(o.status)) ? (
              <form className="mt-4 grid gap-2" onSubmit={(e) => {
                e.preventDefault();
                run("Draft offer created (invisible to candidate).", () =>
                  recruitmentApi.createOffer(activeOrgId, applicationId, {
                    compensationAmount: Number(offerForm.compensationAmount),
                    currency: offerForm.currency,
                    compensationPeriod: offerForm.compensationPeriod,
                    title: offerForm.jobTitle || detail.job.title,
                    location: offerForm.location,
                    startDate: offerForm.startDate
                      ? new Date(offerForm.startDate).toISOString() : null,
                    terms: offerForm.terms,
                    expiresAt: offerForm.expiresAt
                      ? new Date(offerForm.expiresAt).toISOString() : null,
                  }));
              }}>
                <input aria-label="Compensation amount" type="number" min={1} required className={inputCls}
                  placeholder="Compensation amount" value={offerForm.compensationAmount}
                  onChange={(e) => setOfferForm((f) => ({ ...f, compensationAmount: e.target.value }))} />
                <div className="flex gap-2">
                  <input aria-label="Currency" className={inputCls} value={offerForm.currency}
                    onChange={(e) => setOfferForm((f) => ({ ...f, currency: e.target.value.toUpperCase() }))} />
                  <select aria-label="Compensation period" className={inputCls}
                    value={offerForm.compensationPeriod}
                    onChange={(e) => setOfferForm((f) => ({ ...f, compensationPeriod: e.target.value }))}>
                    <option value="year">per year</option>
                    <option value="month">per month</option>
                    <option value="hour">per hour</option>
                  </select>
                </div>
                <input aria-label="Offer job title" className={inputCls} placeholder="Job title"
                  value={offerForm.jobTitle}
                  onChange={(e) => setOfferForm((f) => ({ ...f, jobTitle: e.target.value }))} />
                <input aria-label="Offer location" className={inputCls} placeholder="Location"
                  value={offerForm.location}
                  onChange={(e) => setOfferForm((f) => ({ ...f, location: e.target.value }))} />
                <label className="text-sm text-muted">Start date
                  <input aria-label="Start date" type="date" className={inputCls}
                    value={offerForm.startDate}
                    onChange={(e) => setOfferForm((f) => ({ ...f, startDate: e.target.value }))} />
                </label>
                <label className="text-sm text-muted">Offer expires
                  <input aria-label="Offer expiry" type="date" className={inputCls}
                    value={offerForm.expiresAt}
                    onChange={(e) => setOfferForm((f) => ({ ...f, expiresAt: e.target.value }))} />
                </label>
                <textarea aria-label="Offer terms" className={inputCls} placeholder="Terms"
                  value={offerForm.terms}
                  onChange={(e) => setOfferForm((f) => ({ ...f, terms: e.target.value }))} />
                <button className={btnPrimary}>Create Draft Offer</button>
              </form>
            ) : null}
          </article>
        </aside>
      </div>
    </div>
  );
}
