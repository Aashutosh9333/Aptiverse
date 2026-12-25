"use client";
// B13 P36 Paper Notebook — real paper metadata + real PDF.js reader.
// Private annotations/notebook are fetched only when signed in and are
// never rendered in guest/public views. Metadata-only papers show an
// external open-access link state — no fabricated PDF/pages.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowLeft, ExternalLink, Flag, Star, Trash2, Upload } from "lucide-react";
import { ApiError } from "@/lib/api";
import { SignInPrompt } from "@/features/community/shared/components/SignInPrompt";
import { Btn, Card, DialogShell, Field, inputCls } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import {
  useAnnotationMutations, useAnnotations, useBibliography, useDiscussions,
  useLibraryMutations, useNotebook, usePaper, usePaperActions, useRelated,
  useRequireAuthResearch,
} from "../../hooks/useResearch";
import { researchApi } from "../../services/research.api";
import {
  ANNOTATION_COLORS, toNotebook, type AnnotationColor,
} from "../../services/research.adapters";
import { EquationBreakdown } from "../mathematics/EquationBreakdown";
import type { SelectionInfo } from "../pdf-reader/RealPdfReader";

// Lazy-load the reader (PDF.js chunk + worker) only on this screen.
const RealPdfReader = dynamic(
  () => import("../pdf-reader/RealPdfReader").then((m) => m.RealPdfReader),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-border bg-surface text-sm text-muted" role="status">
        Loading PDF reader…
      </div>
    ),
  },
);

const STYLES = ["APA", "MLA", "IEEE", "BibTeX", "Chicago", "Harvard", "Vancouver"];

export function PaperNotebookPage({ paperId }: { paperId: string }) {
  const { signedIn, meLoading, requireAuth } = useRequireAuthResearch();
  const signInPrompt = useResearchStore((s) => s.signInPrompt);
  const setSignInPrompt = useResearchStore((s) => s.setSignInPrompt);
  const toast = useResearchStore((s) => s.toast);
  const paperQ = usePaper(paperId);
  const paper = paperQ.paper;
  const annotationsQ = useAnnotations(paperId);
  const notebookQ = useNotebook(paperId);
  const related = useRelated(paperId);
  const discussions = useDiscussions(paperId);
  const annMut = useAnnotationMutations(paperId);
  const libMut = useLibraryMutations();
  const actions = usePaperActions(paperId);
  const bibliography = useBibliography();

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [pendingSel, setPendingSel] = useState<SelectionInfo | null>(null);
  const [selColor, setSelColor] = useState<AnnotationColor>("yellow");
  const [selNote, setSelNote] = useState("");
  const [colorFilter, setColorFilter] = useState<string>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNote, setEditNote] = useState("");
  const [citeStyle, setCiteStyle] = useState("APA");
  const [citation, setCitation] = useState("");
  const [bibOutput, setBibOutput] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [discussionTitle, setDiscussionTitle] = useState("");
  const [discussionBody, setDiscussionBody] = useState("");
  const resumed = useRef(false);
  const progressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Resume reading position once metadata (with library state) arrives.
  useEffect(() => {
    if (!resumed.current && paper?.library?.lastPage) {
      resumed.current = true;
      setPage(Math.max(1, paper.library.lastPage));
    }
  }, [paper]);

  const onPageChange = useCallback((p: number, total: number) => {
    setPage(p);
    if (total) setTotalPages(total);
    if (signedIn && total > 0) {
      if (progressTimer.current) clearTimeout(progressTimer.current);
      progressTimer.current = setTimeout(() => {
        libMut.progress.mutate({
          paperId, progress: Math.round((p / total) * 100), lastPage: p,
        });
      }, 800);
    }
    // libMut identity changes per render; progress save is best-effort.
  }, [paperId, signedIn]);

  if (paperQ.isLoading || meLoading) {
    return (
      <div className="mx-auto max-w-[1500px] px-4 py-10 sm:px-6" role="status">
        <p className="text-sm text-muted">Loading paper…</p>
      </div>
    );
  }
  if (paperQ.isError || !paper) {
    const unauthorized = paperQ.error instanceof ApiError && paperQ.error.isUnauthorized;
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Card className="py-10 text-center">
          <p className="font-display text-lg font-bold text-ink">
            {unauthorized ? "Sign in to view this paper" : "Paper not found"}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            {unauthorized
              ? "This paper is not public. Sign in with an account that has access."
              : paperQ.error instanceof Error ? paperQ.error.message : "It may have been removed."}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            {unauthorized
              ? <Btn variant="primary" onClick={() => setSignInPrompt(true)}>Sign in</Btn>
              : <Btn variant="primary" onClick={() => void paperQ.refetch()}>Retry</Btn>}
            <Link href="/research"><Btn>Back to Research</Btn></Link>
          </div>
        </Card>
        <SignInPrompt open={signInPrompt} onClose={() => setSignInPrompt(false)} />
      </div>
    );
  }

  const external = paper.externalUrl || paper.url
    || (paper.doi ? `https://doi.org/${paper.doi}` : "")
    || (paper.arxivId ? `https://arxiv.org/abs/${paper.arxivId}` : "");
  const visibleAnnotations = annotationsQ.annotations.filter(
    (a) => colorFilter === "all" || a.color === colorFilter,
  );

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6">
      <Link href="/research" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden />Research Collection
      </Link>

      {/* Metadata header: provenance, OA status/license, identifiers */}
      <header className="mt-4">
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{paper.title}</h1>
        <p className="mt-2 text-[15px] text-muted">
          {paper.authors.join(", ") || "Unknown authors"}
          {paper.year ? ` · ${paper.year}` : ""}{paper.venue ? ` · ${paper.venue}` : ""}
          {paper.type ? ` · ${paper.type}` : ""}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium">
          {paper.isDemo ? <span className="rounded-full bg-warning-soft px-2.5 py-1 text-warning-strong">Demo paper — labelled sample metadata</span> : null}
          {paper.provider ? <span className="rounded-full bg-pill px-2.5 py-1 text-primary-strong">Source: {paper.provider}</span> : null}
          {paper.provenance ? <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-muted">{paper.provenance}</span> : null}
          {paper.oaStatus ? <span className="rounded-full bg-success-soft px-2.5 py-1 text-success-strong">Open access: {paper.oaStatus}</span> : null}
          {paper.license ? <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-muted">License: {paper.license}</span> : null}
          {paper.doi ? <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-muted">DOI: {paper.doi}</span> : null}
          {paper.arxivId ? <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-muted">arXiv: {paper.arxivId}</span> : null}
          {paper.citedBy !== null ? <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-muted">Cited by {paper.citedBy}</span> : null}
          {paper.topics.map((t) => (
            <span key={t} className="rounded-full bg-surface-subtle px-2.5 py-1 text-muted">{t}</span>
          ))}
        </div>
        {paper.abstract ? (
          <p className="mt-4 max-w-4xl text-sm leading-relaxed text-ink">{paper.abstract}</p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          {paper.library ? (
            <>
              <span className="rounded-full bg-pill px-3 py-1.5 text-sm text-primary-strong">
                {paper.library.status}
                {paper.library.progress !== null ? ` · ${Math.round(paper.library.progress)}% read` : ""}
                {paper.library.lastPage ? ` · last page ${paper.library.lastPage}` : ""}
                {totalPages ? ` · page ${page}/${totalPages}` : ""}
              </span>
              <Btn variant={paper.library.favorite ? "soft" : "default"}
                aria-pressed={paper.library.favorite}
                onClick={() => libMut.patch.mutate({ paperId, patch: { favorite: !paper.library?.favorite } })}>
                <Star className="h-4 w-4" aria-hidden fill={paper.library.favorite ? "currentColor" : "none"} />
                {paper.library.favorite ? "Favorited" : "Favorite"}
              </Btn>
            </>
          ) : (
            <Btn variant="soft" onClick={() => { if (requireAuth()) libMut.add.mutate(paperId); }}>
              Save to library
            </Btn>
          )}
          <Btn onClick={() => { if (requireAuth()) actions.saveResource.mutate(); }}>Save as resource</Btn>
          <Btn variant="ghost" onClick={() => { if (requireAuth()) setReportOpen(true); }}>
            <Flag className="h-4 w-4" aria-hidden />Report
          </Btn>
        </div>
      </header>

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          {paper.documentId ? (
            <RealPdfReader
              documentId={paper.documentId}
              page={page}
              onPageChange={onPageChange}
              annotations={signedIn ? annotationsQ.annotations : []}
              canAnnotate={signedIn}
              onSelection={(sel) => { setPendingSel(sel); setSelNote(""); }}
            />
          ) : (
            <Card className="py-10 text-center">
              <p className="font-display text-lg font-bold text-ink">Metadata only — no PDF stored</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                Aptiverse has this paper&apos;s metadata
                {paper.oaStatus ? ` and an open-access record (${paper.oaStatus})` : ""},
                but no PDF file. We don&apos;t fabricate pages — read it at the source,
                or upload a PDF you have rights to use.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {external ? (
                  <a href={external} target="_blank" rel="noopener noreferrer"
                    onClick={(e) => {
                      if (!window.confirm(`Open the external source in a new tab?\n\n${external}`)) {
                        e.preventDefault();
                      }
                    }}>
                    <Btn variant="primary">
                      <ExternalLink className="h-4 w-4" aria-hidden />Open at source
                    </Btn>
                  </a>
                ) : null}
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle">
                  <Upload className="h-4 w-4" aria-hidden />
                  {actions.upload.isPending ? "Uploading…" : "Upload PDF"}
                  <input type="file" accept="application/pdf,.pdf" className="sr-only"
                    aria-label="Upload PDF for this paper"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      if (!requireAuth()) return;
                      if (file.type && file.type !== "application/pdf") {
                        window.alert("Please choose a PDF file.");
                        return;
                      }
                      actions.upload.mutate(file);
                    }} />
                </label>
              </div>
              {external ? (
                <p className="mt-3 break-all text-xs text-muted">{external}</p>
              ) : null}
            </Card>
          )}

          {pendingSel ? (
            <Card className="space-y-3 border-primary">
              <p className="text-sm font-semibold text-ink">
                Highlight on page {pendingSel.page} (private to you)
              </p>
              <blockquote className="rounded-lg bg-surface-subtle p-3 text-sm text-ink">
                “{pendingSel.text}”
              </blockquote>
              <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Highlight color">
                {ANNOTATION_COLORS.map((c) => (
                  <button key={c.id} type="button" role="radio" aria-checked={selColor === c.id}
                    onClick={() => setSelColor(c.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${selColor === c.id ? "border-primary text-ink" : "border-border text-muted"}`}>
                    <span className="h-3 w-3 rounded-full" style={{ background: c.swatch }} aria-hidden />
                    {c.label}
                  </button>
                ))}
              </div>
              <Field label="Note (optional)">
                <textarea value={selNote} onChange={(e) => setSelNote(e.target.value)}
                  rows={2} className={inputCls} placeholder="Why does this matter?" />
              </Field>
              <div className="flex gap-2">
                <Btn variant="primary" disabled={annMut.create.isPending}
                  onClick={() => {
                    annMut.create.mutate(
                      { page: pendingSel.page, color: selColor, quote: pendingSel.text, note: selNote.trim() || undefined, rects: pendingSel.rects },
                      { onSuccess: () => setPendingSel(null) },
                    );
                  }}>
                  Save highlight
                </Btn>
                <Btn onClick={() => setPendingSel(null)}>Cancel</Btn>
              </div>
            </Card>
          ) : null}

          {/* Citations + bibliography */}
          <Card className="space-y-3">
            <h2 className="font-display text-lg font-bold text-ink">Citation</h2>
            <div className="flex flex-wrap items-end gap-2.5">
              <Field label="Style">
                <select value={citeStyle} onChange={(e) => setCiteStyle(e.target.value)} className={inputCls}>
                  {STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
              <Btn variant="primary" disabled={actions.citation.isPending}
                onClick={() => void actions.citation.mutateAsync(citeStyle)
                  .then(setCitation).catch(() => undefined)}>
                {actions.citation.isPending ? "Formatting…" : "Get citation"}
              </Btn>
              <Btn disabled={bibliography.isPending}
                onClick={() => {
                  if (!requireAuth()) return;
                  void bibliography.mutateAsync({ paperIds: [paperId], style: citeStyle })
                    .then(setBibOutput).catch(() => undefined);
                }}>
                Bibliography entry
              </Btn>
            </div>
            {citation ? (
              <div className="space-y-2">
                <p className="rounded-lg bg-surface-subtle p-3 text-sm text-ink">{citation}</p>
                <Btn onClick={() => void navigator.clipboard?.writeText(citation)}>Copy citation</Btn>
              </div>
            ) : null}
            {bibOutput ? (
              <div className="space-y-2">
                <textarea readOnly value={bibOutput} rows={5} aria-label="Bibliography entry"
                  className={`${inputCls} font-mono`} />
                <Btn onClick={() => void navigator.clipboard?.writeText(bibOutput)}>Copy bibliography</Btn>
              </div>
            ) : null}
          </Card>

          {/* Related */}
          {related.papers.length ? (
            <Card className="space-y-3">
              <h2 className="font-display text-lg font-bold text-ink">Related papers</h2>
              <p className="text-xs text-muted">Deterministic — shared topics, venue and citations. Not AI-generated.</p>
              {related.papers.slice(0, 6).map((p) => (
                <div key={p.id} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/research/${p.id}`} className="font-medium text-ink hover:text-primary">{p.title}</Link>
                    <p className="text-sm text-muted">
                      {p.authors.slice(0, 3).join(", ")}{p.year ? ` · ${p.year}` : ""}
                    </p>
                  </div>
                  <Btn variant="soft" onClick={() => { if (requireAuth()) libMut.add.mutate(p.id); }}>Save</Btn>
                </div>
              ))}
            </Card>
          ) : null}

          {/* Discussions */}
          <Card className="space-y-3">
            <h2 className="font-display text-lg font-bold text-ink">Discussions</h2>
            {discussions.isLoading ? <p className="text-sm text-muted">Loading discussions…</p>
              : discussions.discussions.length === 0
                ? <p className="text-sm text-muted">No community discussion linked to this paper yet.</p>
                : discussions.discussions.map((d) => (
                  <p key={d.id} className="text-sm">
                    <Link href={d.href} className="font-medium text-primary hover:underline">{d.title}</Link>
                    {d.replyCount !== null ? <span className="text-muted"> · {d.replyCount} replies</span> : null}
                  </p>
                ))}
            <form className="space-y-2.5" onSubmit={(e) => {
              e.preventDefault();
              if (!requireAuth()) return;
              actions.createDiscussion.mutate(
                { title: discussionTitle.trim(), body: discussionBody.trim() },
                { onSuccess: () => { setDiscussionTitle(""); setDiscussionBody(""); } },
              );
            }}>
              <Field label="Start a discussion">
                <input value={discussionTitle} onChange={(e) => setDiscussionTitle(e.target.value)}
                  placeholder="Question or takeaway from this paper" className={inputCls} required />
              </Field>
              <Field label="Details">
                <textarea value={discussionBody} onChange={(e) => setDiscussionBody(e.target.value)}
                  rows={3} className={inputCls} required />
              </Field>
              <Btn type="submit" variant="primary" disabled={actions.createDiscussion.isPending}>
                Create discussion
              </Btn>
            </form>
          </Card>
        </div>

        {/* Sidebar: private annotations + notebook + study tool */}
        <aside className="min-w-0 space-y-5">
          {!signedIn ? (
            <Card>
              <h2 className="font-display text-lg font-bold text-ink">Your private workspace</h2>
              <p className="mt-2 text-sm text-muted">
                Highlights and the notebook are private to your account and are
                never shown to guests or other readers. Sign in to use them.
              </p>
              <Btn variant="primary" className="mt-3" onClick={() => setSignInPrompt(true)}>Sign in</Btn>
            </Card>
          ) : (
            <>
              <Card className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-ink">Annotations</h2>
                  <select aria-label="Filter by color" value={colorFilter}
                    onChange={(e) => setColorFilter(e.target.value)}
                    className="rounded-lg border border-border bg-surface px-2 py-1 text-sm text-ink">
                    <option value="all">All colors</option>
                    {ANNOTATION_COLORS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </div>
                <p className="text-xs text-muted">Private to you. Select text in the PDF to add a highlight.</p>
                {annotationsQ.isLoading ? <p className="text-sm text-muted">Loading annotations…</p>
                  : annotationsQ.isError ? (
                    <p className="text-sm text-error-strong" role="alert">
                      Could not load annotations. <button type="button" className="underline"
                        onClick={() => void annotationsQ.refetch()}>Retry</button>
                    </p>
                  ) : visibleAnnotations.length === 0 ? (
                    <p className="text-sm text-muted">No annotations yet.</p>
                  ) : visibleAnnotations.map((a) => (
                    <div key={a.id} className="rounded-xl border border-border p-3">
                      <button type="button" className="block w-full text-left"
                        onClick={() => onPageChange(a.page, totalPages)}>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                          <span className="h-3 w-3 rounded-full"
                            style={{ background: ANNOTATION_COLORS.find((c) => c.id === a.color)?.swatch }}
                            aria-hidden />
                          {ANNOTATION_COLORS.find((c) => c.id === a.color)?.label} · p. {a.page}
                        </span>
                        {a.quote ? <span className="mt-1 block text-sm text-ink">“{a.quote}”</span> : null}
                        {a.note ? <span className="mt-1 block text-sm text-muted">{a.note}</span> : null}
                      </button>
                      {editingId === a.id ? (
                        <form className="mt-2 space-y-2" onSubmit={(e) => {
                          e.preventDefault();
                          annMut.update.mutate({ id: a.id, input: { note: editNote } });
                          setEditingId(null);
                        }}>
                          <textarea value={editNote} onChange={(e) => setEditNote(e.target.value)}
                            rows={2} aria-label="Annotation note" className={inputCls} />
                          <div className="flex flex-wrap gap-1.5" aria-label="Annotation color">
                            {ANNOTATION_COLORS.map((c) => (
                              <button key={c.id} type="button" aria-label={`Set color ${c.label}`}
                                onClick={() => annMut.update.mutate({ id: a.id, input: { color: c.id } })}
                                className={`h-6 w-6 rounded-full border-2 ${a.color === c.id ? "border-primary" : "border-transparent"}`}
                                style={{ background: c.swatch }} />
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <Btn type="submit" variant="primary">Save</Btn>
                            <Btn onClick={() => setEditingId(null)}>Cancel</Btn>
                          </div>
                        </form>
                      ) : (
                        <div className="mt-2 flex gap-2">
                          <Btn variant="ghost" onClick={() => { setEditingId(a.id); setEditNote(a.note); }}>Edit</Btn>
                          <Btn variant="ghost" aria-label="Delete annotation"
                            onClick={() => {
                              if (window.confirm("Delete this annotation?")) annMut.remove.mutate(a.id);
                            }}>
                            <Trash2 className="h-4 w-4" aria-hidden />Delete
                          </Btn>
                        </div>
                      )}
                    </div>
                  ))}
              </Card>
              <NotebookEditor paperId={paperId}
                initial={notebookQ.notebook?.content ?? null}
                revision={notebookQ.notebook?.revision ?? null}
                loading={notebookQ.isLoading}
                loadError={notebookQ.isError}
                onRetry={() => void notebookQ.refetch()} />
            </>
          )}

          <Card>
            <h2 className="font-display text-lg font-bold text-ink">Study tool</h2>
            <p className="mb-3 mt-1 text-xs text-muted">
              Interactive attention calculator — an educational example, validated
              inputs, weights always sum to 100%.
            </p>
            <EquationBreakdown />
          </Card>
        </aside>
      </div>

      {reportOpen ? (
        <ReportDialog onClose={() => setReportOpen(false)}
          pending={actions.report.isPending}
          onSubmit={(reason, description) => actions.report.mutate(
            { reason, description }, { onSuccess: () => setReportOpen(false) },
          )} />
      ) : null}
      <SignInPrompt open={signInPrompt} onClose={() => setSignInPrompt(false)} />
      {toast ? (
        <div role="status" className="fixed bottom-6 left-1/2 z-[60] max-w-[92vw] -translate-x-1/2 rounded-xl bg-ink px-4 py-2.5 text-center text-sm font-medium text-surface shadow-xl">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

/** Private notebook with debounced autosave + revision conflict handling. */
function NotebookEditor({ paperId, initial, revision, loading, loadError, onRetry }: {
  paperId: string; initial: string | null;
  revision: number | string | null; loading: boolean;
  loadError: boolean; onRetry: () => void;
}) {
  const [content, setContent] = useState("");
  const [rev, setRev] = useState<number | string | null>(revision);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "conflict" | "error">("idle");
  const [serverContent, setServerContent] = useState<string | null>(null);
  const hydrated = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!hydrated.current && initial !== null) {
      hydrated.current = true;
      setContent(initial);
      setRev(revision);
    }
  }, [initial, revision]);

  const save = useCallback(async (text: string, baseRev: number | string | null, force = false) => {
    setStatus("saving");
    try {
      const res = await researchApi.saveNotebook(paperId, text, force ? null : baseRev);
      const nb = toNotebook(res);
      setRev(nb.revision ?? baseRev);
      setStatus("saved");
      setServerContent(null);
    } catch (e) {
      if (e instanceof ApiError && (e.status === 409 || e.code === "CONFLICT" || e.code === "REVISION_CONFLICT")) {
        setStatus("conflict");
        try {
          const fresh = toNotebook(await researchApi.notebook(paperId));
          setServerContent(fresh.content);
          setRev(fresh.revision);
        } catch { /* keep local copy visible */ }
      } else {
        setStatus("error");
      }
    }
  }, [paperId]);

  const onChange = (text: string) => {
    setContent(text);
    if (status === "conflict") return; // resolve conflict before autosaving again
    setStatus("idle");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(text, rev), 1200);
  };

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-ink">Notebook</h2>
        <span className="text-xs text-muted" role="status">
          {loading ? "Loading…"
            : status === "saving" ? "Saving…"
            : status === "saved" ? "All changes saved"
            : status === "conflict" ? "Save conflict"
            : status === "error" ? "Save failed — keep typing to retry"
            : "Private · autosaves"}
        </span>
      </div>
      {loadError ? (
        <p className="text-sm text-error-strong" role="alert">
          Could not load your notebook. <button type="button" className="underline" onClick={onRetry}>Retry</button>
        </p>
      ) : null}
      {status === "conflict" ? (
        <div className="rounded-lg bg-warning-soft p-3 text-sm text-warning-strong" role="alert">
          <p className="font-medium">This notebook changed elsewhere since you opened it.</p>
          <p className="mt-1">Your local text below is preserved. Reload the server version, or overwrite it with yours.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Btn onClick={() => {
              if (serverContent !== null) setContent(serverContent);
              setServerContent(null); setStatus("saved");
            }}>Reload server version</Btn>
            <Btn variant="primary" onClick={() => void save(content, rev)}>
              Overwrite with mine
            </Btn>
          </div>
          {serverContent !== null ? (
            <details className="mt-2">
              <summary className="cursor-pointer">Preview server version</summary>
              <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-surface p-2 text-xs text-ink">
                {serverContent || "(empty)"}
              </pre>
            </details>
          ) : null}
        </div>
      ) : null}
      <textarea value={content} onChange={(e) => onChange(e.target.value)}
        disabled={loading} rows={12} aria-label="Private research notebook"
        placeholder="Key ideas, questions, implementation notes… (only you can see this)"
        className={inputCls} />
    </Card>
  );
}

function ReportDialog({ onClose, onSubmit, pending }: {
  onClose: () => void; pending: boolean;
  onSubmit: (reason: string, description?: string) => void;
}) {
  const [reason, setReason] = useState("incorrect-metadata");
  const [description, setDescription] = useState("");
  return (
    <DialogShell title="Report this paper" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => {
        e.preventDefault();
        onSubmit(reason, description.trim() || undefined);
      }}>
        <Field label="Reason">
          <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls}>
            <option value="incorrect-metadata">Incorrect metadata</option>
            <option value="broken-link">Broken external link</option>
            <option value="copyright">Copyright concern</option>
            <option value="duplicate">Duplicate record</option>
            <option value="other">Other</option>
          </select>
        </Field>
        <Field label="Details (optional)">
          <textarea value={description} onChange={(e) => setDescription(e.target.value)}
            rows={3} className={inputCls} />
        </Field>
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn type="submit" variant="primary" disabled={pending}>Submit report</Btn>
        </div>
      </form>
    </DialogShell>
  );
}
