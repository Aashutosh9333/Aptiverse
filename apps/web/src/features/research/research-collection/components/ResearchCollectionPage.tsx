"use client";
// B13 P35 Research Collection — real /api/v1/research data.
// Guests see public catalogue/discovery metadata only; library,
// collections, import, analytics and bibliography require sign-in.
// No sample/mock fallback for anyone.
import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { BookOpen, FolderPlus, Search, Sparkles, Star, Trash2, Upload } from "lucide-react";
import { SignInPrompt } from "@/features/community/shared/components/SignInPrompt";
import { Btn, Card, DialogShell, DrawerShell, Field, inputCls } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchTab } from "../../types/research.types";
import {
  useAnalytics, useBibliography, useCollectionItems, useCollectionMutations,
  useCollections, useDiscover, useImportMutations, useLibrary,
  useLibraryMutations, usePapers, useProviders, useRelated,
  useRequireAuthResearch, useTopics,
} from "../../hooks/useResearch";
import {
  analyticsActivity, num, type ImportPreview, type PaperView,
} from "../../services/research.adapters";

const TABS: { id: ResearchTab; label: string }[] = [
  { id: "library", label: "My Library" }, { id: "discover", label: "Discover" },
  { id: "queue", label: "Reading Queue" }, { id: "collections", label: "Collections" },
  { id: "notes", label: "Research Notes" }, { id: "citations", label: "Citations" },
  { id: "shared", label: "Shared With Me" },
];
const STATUSES = ["unread", "reading", "completed", "archived"];
const STYLES = ["APA", "MLA", "IEEE", "BibTeX", "Chicago", "Harvard", "Vancouver"];

function StateBox({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <Card className="py-10 text-center">
      <p className="font-display text-lg font-bold text-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </Card>
  );
}
function PaperMeta({ p }: { p: PaperView }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-medium">
      {p.isDemo ? <span className="rounded-full bg-warning-soft px-2 py-0.5 text-warning-strong">Demo paper</span> : null}
      {p.provider ? <span className="rounded-full bg-pill px-2 py-0.5 text-primary-strong">via {p.provider}</span> : null}
      {p.oaStatus ? <span className="rounded-full bg-success-soft px-2 py-0.5 text-success-strong">Open access: {p.oaStatus}</span> : null}
      {p.license ? <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-muted">{p.license}</span> : null}
      <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-muted">{p.hasPdf ? "PDF available" : "Metadata only"}</span>
      {p.citedBy !== null ? <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-muted">Cited by {p.citedBy}</span> : null}
      {p.topics.slice(0, 4).map((t) => (
        <span key={t} className="rounded-full bg-surface-subtle px-2 py-0.5 text-muted">{t}</span>
      ))}
    </div>
  );
}

export function ResearchCollectionPage() {
  const tab = useResearchStore((s) => s.tab);
  const setTab = useResearchStore((s) => s.setTab);
  const toast = useResearchStore((s) => s.toast);
  const signInPrompt = useResearchStore((s) => s.signInPrompt);
  const setSignInPrompt = useResearchStore((s) => s.setSignInPrompt);
  const importOpen = useResearchStore((s) => s.importOpen);
  const setImportOpen = useResearchStore((s) => s.setImportOpen);
  const provider = useResearchStore((s) => s.provider);
  const setProvider = useResearchStore((s) => s.setProvider);
  const page = useResearchStore((s) => s.page);
  const setPage = useResearchStore((s) => s.setPage);
  const citationIds = useResearchStore((s) => s.citationPaperIds);
  const toggleCitation = useResearchStore((s) => s.toggleCitationPaper);
  const { signedIn, meLoading, requireAuth } = useRequireAuthResearch();

  const [query, setQuery] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [sort, setSort] = useState("recent");
  const [status, setStatus] = useState("all");
  const [topic, setTopic] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [yearFrom, setYearFrom] = useState("");
  const [yearTo, setYearTo] = useState("");
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [activeCollection, setActiveCollection] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState<Record<string, string>>({});

  const listParams = {
    q: appliedQ || undefined, sort, page, limit: 20,
    topic: topic || undefined,
    yearFrom: yearFrom ? Number(yearFrom) : undefined,
    yearTo: yearTo ? Number(yearTo) : undefined,
    status: status !== "all" ? status : undefined,
    favorite: favoritesOnly || undefined,
  };
  const catalogue = usePapers(listParams);
  const library = useLibrary(listParams);
  const discover = useDiscover(
    { q: appliedQ || undefined, provider: provider || undefined, yearFrom: yearFrom ? Number(yearFrom) : undefined, yearTo: yearTo ? Number(yearTo) : undefined, limit: 20 },
    tab === "discover" && signedIn && appliedQ.trim().length >= 2,
  );
  const providers = useProviders();
  const topics = useTopics();
  const collections = useCollections();
  const analytics = useAnalytics();
  const libMut = useLibraryMutations();
  const colMut = useCollectionMutations();

  const mainList = signedIn ? library : catalogue;
  const queuePapers = useMemo(
    () => library.papers
      .filter((p) => p.library && p.library.status !== "completed" && !p.library.archived)
      .sort((a, b) => (a.library?.queuePriority ?? 999) - (b.library?.queuePriority ?? 999)),
    [library.papers],
  );
  // Deterministic recommendations: related to your most recent library
  // paper (shared topics/venue on the server), labelled as such.
  const seedPaper = library.papers[0];
  const recommendations = useRelated(seedPaper?.id ?? "", signedIn && tab === "library" && Boolean(seedPaper));
  const selectedProvider = providers.providers.find((p) => p.id === provider);

  const imp = useImportMutations();
  const renderPaper = (p: PaperView, opts: { inLibraryList?: boolean } = {}) => (
    <Card key={p.id || p.title} className="flex flex-col gap-2 sm:flex-row sm:items-start">
      {p.id ? (
        <label className="flex items-center gap-2 pt-1 text-xs text-muted">
          <input type="checkbox" aria-label={`Select ${p.title} for bibliography`}
            checked={citationIds.includes(p.id)} onChange={() => toggleCitation(p.id)}
            className="h-4 w-4 accent-primary" />Cite
        </label>
      ) : <span className="w-10 shrink-0" aria-hidden />}
      <div className="min-w-0 flex-1">
        {p.id ? (
          <Link href={`/research/${p.id}`} className="font-display text-base font-bold text-ink hover:text-primary">
            {p.title}
          </Link>
        ) : (
          <span className="font-display text-base font-bold text-ink">{p.title}</span>
        )}
        {p.normalized && !p.existingPaperId ? (
          <span className="ml-2 rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] text-muted">
            Provider result — not saved yet
          </span>
        ) : null}
        {p.existingPaperId ? (
          <span className="ml-2 rounded-full bg-warning-soft px-2 py-0.5 text-[11px] text-warning-strong">
            Already in catalogue
          </span>
        ) : null}
        <p className="mt-0.5 text-sm text-muted">
          {p.authors.slice(0, 6).join(", ") || "Unknown authors"}
          {p.year ? ` · ${p.year}` : ""}{p.venue ? ` · ${p.venue}` : ""}
        </p>
        {p.abstract ? <p className="mt-1 line-clamp-2 text-sm text-muted">{p.abstract}</p> : null}
        <PaperMeta p={p} />
        {p.library ? (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">
              {p.library.progress !== null
                ? `Progress ${Math.round(p.library.progress)}%`
                : p.library.lastPage ? `Last read page ${p.library.lastPage}` : "Not started"}
            </span>
            {p.library.progress !== null ? (
              <span className="h-2 w-28 overflow-hidden rounded-full bg-surface-subtle" aria-hidden>
                <span className="block h-full bg-primary" style={{ width: `${p.library.progress}%` }} />
              </span>
            ) : null}
            {p.library.tags.map((t) => (
              <span key={t} className="rounded-full bg-pill px-2 py-0.5 text-[11px] text-primary-strong">{t}</span>
            ))}
            <form className="flex items-center gap-1" onSubmit={(e) => {
              e.preventDefault();
              const tags = (tagDraft[p.id] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
              libMut.patch.mutate({ paperId: p.id, patch: { tags } });
            }}>
              <input aria-label={`Tags for ${p.title}`} placeholder="tags, comma separated"
                value={tagDraft[p.id] ?? p.library.tags.join(", ")}
                onChange={(e) => setTagDraft({ ...tagDraft, [p.id]: e.target.value })}
                className="w-44 rounded-lg border border-border bg-surface px-2 py-1 text-xs text-ink" />
              <Btn type="submit" variant="ghost">Save tags</Btn>
            </form>
          </div>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {p.library || opts.inLibraryList ? (
          <>
            <select aria-label="Reading status" value={p.library?.status ?? "unread"}
              onChange={(e) => libMut.patch.mutate({ paperId: p.id, patch: { status: e.target.value } })}
              className="rounded-[10px] border border-border bg-surface px-2 py-1.5 text-sm text-ink">
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <Btn variant={p.library?.favorite ? "soft" : "default"} aria-pressed={Boolean(p.library?.favorite)}
              aria-label={p.library?.favorite ? "Remove favorite" : "Mark favorite"}
              onClick={() => libMut.patch.mutate({ paperId: p.id, patch: { favorite: !p.library?.favorite } })}>
              <Star className="h-4 w-4" aria-hidden fill={p.library?.favorite ? "currentColor" : "none"} />
            </Btn>
            <Btn variant="ghost" aria-label="Remove from library" onClick={() => libMut.remove.mutate(p.id)}>
              <Trash2 className="h-4 w-4" aria-hidden />
            </Btn>
          </>
        ) : (
          <Btn variant="soft" disabled={imp.confirm.isPending} onClick={() => {
            if (!requireAuth()) return;
            // Discover rows are not persisted yet: confirm-import them.
            if (p.normalized && !p.existingPaperId) {
              imp.confirm.mutate({ paper: p.normalized, addToLibrary: true });
            } else if (p.id) {
              libMut.add.mutate(p.id);
            }
          }}>
            <BookOpen className="h-4 w-4" aria-hidden />Save to library
          </Btn>
        )}
        {signedIn && collections.collections.length ? (
          <select aria-label="Add to collection" value=""
            onChange={(e) => { if (e.target.value) colMut.addItem.mutate({ id: e.target.value, paperId: p.id }); }}
            className="rounded-[10px] border border-border bg-surface px-2 py-1.5 text-sm text-ink">
            <option value="">Add to collection…</option>
            {collections.collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        ) : null}
      </div>
    </Card>
  );

  const pagination = (meta: { page: number; totalPages: number; total: number } | null) =>
    meta && meta.totalPages > 1 ? (
      <div className="flex items-center justify-center gap-3 text-sm">
        <Btn disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Btn>
        <span className="text-muted">Page {meta.page} of {meta.totalPages} · {meta.total} papers</span>
        <Btn disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>Next</Btn>
      </div>
    ) : null;

  const filtersBar = (
    <form className="flex flex-wrap items-end gap-2.5"
      onSubmit={(e) => { e.preventDefault(); setAppliedQ(query.trim()); setPage(1); }}>
      <div className="min-w-56 flex-1">
        <Field label="Search papers">
          <input value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Title, author, DOI, keyword…" className={inputCls} />
        </Field>
      </div>
      <Field label="Topic">
        <select value={topic} onChange={(e) => { setTopic(e.target.value); setPage(1); }} className={inputCls}>
          <option value="">All topics</option>
          {topics.topics.map((t) => (
            <option key={t.id} value={t.id}>{t.name}{t.count !== null ? ` (${t.count})` : ""}</option>
          ))}
        </select>
      </Field>
      {signedIn ? (
        <Field label="Status">
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={inputCls}>
            <option value="all">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
      ) : null}
      <Field label="Year from">
        <input inputMode="numeric" value={yearFrom} placeholder="2015"
          onChange={(e) => setYearFrom(e.target.value.replace(/[^0-9]/g, ""))} className={`${inputCls} w-24`} />
      </Field>
      <Field label="Year to">
        <input inputMode="numeric" value={yearTo} placeholder="2026"
          onChange={(e) => setYearTo(e.target.value.replace(/[^0-9]/g, ""))} className={`${inputCls} w-24`} />
      </Field>
      <Field label="Sort">
        <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className={inputCls}>
          <option value="recent">Recently added</option>
          <option value="title">Title A–Z</option>
          <option value="year-desc">Year (newest)</option>
          <option value="year-asc">Year (oldest)</option>
          <option value="citations">Most cited</option>
          <option value="progress">Reading progress</option>
        </select>
      </Field>
      {signedIn ? (
        <label className="flex items-center gap-2 pb-2 text-sm text-ink">
          <input type="checkbox" checked={favoritesOnly}
            onChange={(e) => { setFavoritesOnly(e.target.checked); setPage(1); }}
            className="h-4 w-4 accent-primary" />Favorites only
        </label>
      ) : null}
      <Btn type="submit" variant="primary"><Search className="h-4 w-4" aria-hidden />Search</Btn>
    </form>
  );

  const a = analytics.analytics;
  const activity = a ? analyticsActivity(a) : [];

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Research Collection</h1>
            {!signedIn && !meLoading ? (
              <span className="rounded-full bg-pill px-2.5 py-0.5 text-[11px] font-semibold text-primary-strong">
                Guest — public metadata only
              </span>
            ) : null}
          </div>
          <p className="mt-2 max-w-xl text-[15px] text-muted">
            Discover, organize and understand research that advances your engineering knowledge.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Btn onClick={() => { if (requireAuth()) setCollectionOpen(true); }}>
            <FolderPlus className="h-4 w-4" aria-hidden />New Collection
          </Btn>
          <Btn variant="primary" onClick={() => { if (requireAuth()) setImportOpen(true); }}>
            <Upload className="h-4 w-4" aria-hidden />Import Paper
          </Btn>
        </div>
      </header>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Catalogue papers", value: catalogue.meta?.total },
          { label: "In your library", value: signedIn ? (num(a ?? {}, "libraryTotal", "libraryCount", "totalPapers") ?? library.meta?.total) : undefined },
          { label: "Completed", value: signedIn ? (num((a?.library ?? {}) as Record<string, unknown>, "COMPLETED") ?? num(a ?? {}, "completedCount", "completed")) : undefined },
          { label: "Annotations (private)", value: signedIn ? num(a ?? {}, "annotations", "annotationCount") : undefined },
        ].map((m) => (
          <Card key={m.label} className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{m.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">
              {m.value === undefined || m.value === null ? "—" : m.value}
            </p>
          </Card>
        ))}
      </div>
      {signedIn && activity.length ? (
        <Card className="mt-3 p-4">
          <p className="text-sm font-semibold text-ink">Research activity</p>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {activity.slice(0, 6).map((x, i) => (
              <li key={i}>{x.label}{x.at ? ` · ${new Date(x.at).toLocaleDateString()}` : ""}</li>
            ))}
          </ul>
        </Card>
      ) : null}
      {!signedIn && !meLoading ? (
        <p className="mt-3 text-sm text-muted">
          You are browsing the public catalogue. Sign in to keep a private library,
          collections, highlights and notebooks — nothing private is shown to guests.
        </p>
      ) : null}

      <nav aria-label="Research sections" className="mt-5 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => { setTab(t.id); setPage(1); }}
            aria-current={tab === t.id ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-medium transition ${tab === t.id
              ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>
            {t.label}
          </button>
        ))}
      </nav>

      <div className="mt-5 space-y-4">
        {tab === "library" ? (
          <>
            {filtersBar}
            {mainList.isLoading || meLoading
              ? <StateBox title="Loading papers…" body="Fetching from the research service." />
              : mainList.isError ? (
                <StateBox title="Could not load papers"
                  body={mainList.error instanceof Error ? mainList.error.message : "Please retry."}
                  action={<Btn variant="primary" onClick={() => void mainList.refetch()}>Retry</Btn>} />
              ) : mainList.papers.length === 0 ? (
                <StateBox title={signedIn ? "Your library is empty" : "No papers found"}
                  body={signedIn
                    ? "Import a paper by DOI, arXiv ID, URL, BibTeX or RIS, or save one from Discover."
                    : "Try a different search, or check Discover for provider results."}
                  action={signedIn
                    ? <Btn variant="primary" onClick={() => setImportOpen(true)}>Import a paper</Btn>
                    : <Btn variant="primary" onClick={() => setTab("discover")}>Open Discover</Btn>} />
              ) : (
                <div className="space-y-3">
                  {mainList.papers.map((p) => renderPaper(p, { inLibraryList: signedIn }))}
                  {pagination(mainList.meta)}
                </div>
              )}
            {signedIn && seedPaper && recommendations.papers.length ? (
              <section aria-label="Recommendations" className="space-y-3">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                  <Sparkles className="h-5 w-5 text-accent-purple" aria-hidden />Recommended next
                </h2>
                <p className="text-xs text-muted">
                  Deterministic recommendations based on topics/venue shared with
                  “{seedPaper.title}” — not AI-generated.
                </p>
                {recommendations.papers.slice(0, 5).map((p) => renderPaper(p))}
              </section>
            ) : null}
          </>
        ) : null}

        {tab === "discover" ? (
          <>
            <div className="flex flex-wrap items-end gap-2.5">
              <Field label="Provider">
                <select value={provider} onChange={(e) => setProvider(e.target.value)} className={inputCls}>
                  <option value="">OpenAlex (default)</option>
                  {providers.providers.map((p) => (
                    <option key={p.id} value={p.id} disabled={!p.available}>
                      {p.name}{p.available ? "" : " (unavailable)"}
                    </option>
                  ))}
                </select>
              </Field>
              {providers.isError ? (
                <p className="pb-2 text-sm text-error-strong" role="alert">
                  Provider list unavailable right now — discovery may be limited.
                </p>
              ) : selectedProvider && !selectedProvider.available ? (
                <p className="pb-2 text-sm text-warning-strong" role="alert">
                  {selectedProvider.name} is unavailable{selectedProvider.note ? `: ${selectedProvider.note}` : ""}.
                </p>
              ) : null}
            </div>
            {topics.topics.length ? (
              <div className="flex flex-wrap gap-1.5" aria-label="Topics">
                {topics.topics.slice(0, 24).map((t) => (
                  <button key={t.id} type="button"
                    onClick={() => { setTopic(topic === t.id ? "" : t.id); setPage(1); }}
                    aria-pressed={topic === t.id}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${topic === t.id
                      ? "bg-primary-filled text-white" : "bg-surface-subtle text-muted hover:text-ink"}`}>
                    {t.name}{t.count !== null ? ` · ${t.count}` : ""}
                  </button>
                ))}
              </div>
            ) : null}
            {filtersBar}
            {!signedIn && !meLoading ? (
              <StateBox title="Sign in to discover papers"
                body="Provider discovery (Crossref, OpenAlex, arXiv, Semantic Scholar) needs an account. The public catalogue stays open to guests."
                action={<Btn variant="primary" onClick={() => setSignInPrompt(true)}>Sign in</Btn>} />
            ) : appliedQ.trim().length < 2 ? (
              <StateBox title="Search the providers"
                body="Enter at least 2 characters above and press Search. Results are labelled by provider and are not saved until you choose Save." />
            ) : discover.isLoading
              ? <StateBox title="Searching providers…" body="Querying the selected research providers." />
              : discover.isError ? (
                <StateBox title="Discovery unavailable"
                  body={discover.error instanceof Error ? discover.error.message : "The provider could not be reached. Your library is unaffected."}
                  action={<Btn variant="primary" onClick={() => void discover.refetch()}>Retry</Btn>} />
              ) : discover.papers.length === 0 ? (
                <StateBox title="No discovery results" body="Try another provider, topic or search term." />
              ) : (
                <div className="space-y-3">
                  {discover.papers.map((p) => renderPaper(p))}
                  {pagination(discover.meta)}
                </div>
              )}
          </>
        ) : null}

        {tab === "queue" ? (
          !signedIn ? (
            <StateBox title="Sign in for your reading queue"
              body="Your queue, progress and favorites are private to your account."
              action={<Btn variant="primary" onClick={() => setSignInPrompt(true)}>Sign in</Btn>} />
          ) : library.isLoading ? <StateBox title="Loading queue…" body="Fetching your library." />
          : queuePapers.length === 0 ? (
            <StateBox title="Queue is clear" body="Papers you save as unread or reading will appear here in queue order." />
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted">Unread and in-progress papers, in queue order. Resume from the paper page.</p>
              {queuePapers.map((p) => renderPaper(p, { inLibraryList: true }))}
            </div>
          )
        ) : null}

        {tab === "collections" || tab === "shared" ? (
          !signedIn ? (
            <StateBox title="Sign in for collections" body="Collections are private unless you share them."
              action={<Btn variant="primary" onClick={() => setSignInPrompt(true)}>Sign in</Btn>} />
          ) : (
            <CollectionsPanel sharedOnly={tab === "shared"}
              active={activeCollection} setActive={setActiveCollection}
              onNew={() => setCollectionOpen(true)} renderPaper={renderPaper} />
          )
        ) : null}

        {tab === "notes" ? (
          !signedIn ? (
            <StateBox title="Sign in for research notes"
              body="Notebooks and highlights are private to your account and never shown publicly."
              action={<Btn variant="primary" onClick={() => setSignInPrompt(true)}>Sign in</Btn>} />
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted">
                Each paper has a private notebook with autosave. Open a paper to read and write side by side.
              </p>
              {library.papers.length === 0
                ? <StateBox title="No papers yet" body="Save or import a paper first, then open it to start its notebook." />
                : library.papers.map((p) => (
                  <Card key={p.id} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{p.title}</p>
                      <p className="text-sm text-muted">{p.library?.progress != null ? `${Math.round(p.library.progress)}% read` : p.library?.lastPage ? `last read page ${p.library.lastPage}` : "not started"}</p>
                    </div>
                    <Link href={`/research/${p.id}`}><Btn variant="soft">Open notebook</Btn></Link>
                  </Card>
                ))}
            </div>
          )
        ) : null}

        {tab === "citations" ? (
          <BibliographyPanel signedIn={signedIn} selectedIds={citationIds}
            collections={collections.collections}
            onRequireAuth={() => setSignInPrompt(true)} />
        ) : null}
      </div>

      {importOpen ? <ImportDrawer onClose={() => setImportOpen(false)} /> : null}
      {collectionOpen ? (
        <CollectionDialog onClose={() => setCollectionOpen(false)}
          onCreate={(input) => { colMut.create.mutate(input); setCollectionOpen(false); }} />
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

function CollectionsPanel({ sharedOnly, active, setActive, onNew, renderPaper }: {
  sharedOnly: boolean; active: string | null; setActive: (id: string | null) => void;
  onNew: () => void; renderPaper: (p: PaperView) => ReactNode;
}) {
  const collections = useCollections();
  const items = useCollectionItems(active);
  const colMut = useCollectionMutations();
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const list = collections.collections.filter((c) => (sharedOnly ? c.visibility !== "personal" : true));
  if (collections.isLoading) return <StateBox title="Loading collections…" body="Fetching your collections." />;
  if (collections.isError) {
    return <StateBox title="Could not load collections"
      body={collections.error instanceof Error ? collections.error.message : "Please retry."}
      action={<Btn variant="primary" onClick={() => void collections.refetch()}>Retry</Btn>} />;
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">
          {sharedOnly ? "Collections shared beyond just you." : "Organize papers into collections."}
        </p>
        <Btn variant="primary" onClick={onNew}><FolderPlus className="h-4 w-4" aria-hidden />New Collection</Btn>
      </div>
      {list.length === 0 ? (
        <StateBox title={sharedOnly ? "Nothing shared yet" : "No collections yet"}
          body={sharedOnly ? "Collections you mark shared will appear here." : "Create a collection, then add papers from your library."} />
      ) : list.map((c) => (
        <Card key={c.id}>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="min-w-0 flex-1 text-left"
              onClick={() => setActive(active === c.id ? null : c.id)} aria-expanded={active === c.id}>
              <span className="font-display font-bold text-ink">{c.name}</span>
              <span className="ml-2 text-sm text-muted">
                {c.itemCount !== null ? `${c.itemCount} papers · ` : ""}{c.visibility}
              </span>
              {c.description ? <span className="block truncate text-sm text-muted">{c.description}</span> : null}
            </button>
            <Btn variant="ghost" onClick={() => { setEditing(c.id); setEditName(c.name); }}>Rename</Btn>
            <Btn variant="ghost" aria-label={`Delete ${c.name}`}
              onClick={() => {
                if (window.confirm(`Delete collection “${c.name}”? Papers stay in your library.`)) {
                  colMut.remove.mutate(c.id);
                }
              }}>
              <Trash2 className="h-4 w-4" aria-hidden />
            </Btn>
          </div>
          {editing === c.id ? (
            <form className="mt-3 flex gap-2" onSubmit={(e) => {
              e.preventDefault();
              colMut.update.mutate({ id: c.id, input: { name: editName.trim() } });
              setEditing(null);
            }}>
              <input value={editName} onChange={(e) => setEditName(e.target.value)}
                aria-label="Collection name" className={inputCls} required />
              <Btn type="submit" variant="primary">Save</Btn>
              <Btn onClick={() => setEditing(null)}>Cancel</Btn>
            </form>
          ) : null}
          {active === c.id ? (
            <div className="mt-3 space-y-3">
              {items.isLoading ? <p className="text-sm text-muted">Loading papers…</p>
                : items.papers.length === 0
                  ? <p className="text-sm text-muted">No papers in this collection yet. Add them from your library.</p>
                  : items.papers.map((p) => (
                    <div key={p.id} className="space-y-1">
                      {renderPaper(p)}
                      <Btn variant="ghost" onClick={() => colMut.removeItem.mutate({ id: c.id, paperId: p.id })}>
                        Remove from collection
                      </Btn>
                    </div>
                  ))}
            </div>
          ) : null}
        </Card>
      ))}
    </div>
  );
}

function CollectionDialog({ onClose, onCreate }: {
  onClose: () => void;
  onCreate: (input: { name: string; description?: string; visibility?: string }) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState("personal");
  return (
    <DialogShell title="New collection" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => {
        e.preventDefault();
        onCreate({ name: name.trim(), description: description.trim() || undefined, visibility });
      }}>
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} required />
        </Field>
        <Field label="Description">
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} rows={3} />
        </Field>
        <Field label="Visibility">
          <select value={visibility} onChange={(e) => setVisibility(e.target.value)} className={inputCls}>
            <option value="personal">Personal (only me)</option>
            <option value="shared">Shared</option>
            <option value="public">Public</option>
          </select>
        </Field>
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn type="submit" variant="primary">Create collection</Btn>
        </div>
      </form>
    </DialogShell>
  );
}

function BibliographyPanel({ signedIn, selectedIds, collections, onRequireAuth }: {
  signedIn: boolean; selectedIds: string[];
  collections: { id: string; name: string }[]; onRequireAuth: () => void;
}) {
  const [style, setStyle] = useState("APA");
  const [collectionId, setCollectionId] = useState("");
  const [output, setOutput] = useState("");
  const bib = useBibliography();
  const generate = async () => {
    if (!signedIn) { onRequireAuth(); return; }
    const text = await bib.mutateAsync({
      style, ...(collectionId ? { collectionId } : { paperIds: selectedIds }),
    }).catch(() => "");
    setOutput(text || "The server returned an empty bibliography.");
  };
  const download = () => {
    const ext = style === "BibTeX" ? "bib" : "txt";
    const url = URL.createObjectURL(new Blob([output], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url; a.download = `bibliography.${ext}`; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Card className="space-y-3">
      <h2 className="font-display text-lg font-bold text-ink">Bibliography export</h2>
      <p className="text-sm text-muted">
        Tick “Cite” on papers in your library or Discover ({selectedIds.length} selected),
        or export a whole collection.
      </p>
      <div className="flex flex-wrap items-end gap-2.5">
        <Field label="Style">
          <select value={style} onChange={(e) => setStyle(e.target.value)} className={inputCls}>
            {STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Collection (optional)">
          <select value={collectionId} onChange={(e) => setCollectionId(e.target.value)} className={inputCls}>
            <option value="">Use selected papers</option>
            {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Btn variant="primary" disabled={bib.isPending || (!collectionId && selectedIds.length === 0)}
          onClick={() => void generate()}>
          {bib.isPending ? "Generating…" : "Generate bibliography"}
        </Btn>
      </div>
      {output ? (
        <>
          <textarea readOnly value={output} rows={10} aria-label="Generated bibliography"
            className={`${inputCls} font-mono`} />
          <div className="flex gap-2">
            <Btn onClick={() => void navigator.clipboard?.writeText(output)}>Copy</Btn>
            <Btn onClick={download}>Download</Btn>
          </div>
        </>
      ) : null}
    </Card>
  );
}

function ImportDrawer({ onClose }: { onClose: () => void }) {
  const [method, setMethod] = useState<"doi" | "arxiv" | "url" | "manual" | "bibtex" | "ris">("doi");
  const [value, setValue] = useState("");
  const [manual, setManual] = useState({ title: "", authors: "", year: "", venue: "", abstract: "" });
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const imp = useImportMutations();
  const busy = imp.preview.isPending || imp.bibtex.isPending || imp.ris.isPending || imp.confirm.isPending;

  const runPreview = async () => {
    setPreview(null);
    try {
      if (method === "bibtex") setPreview(await imp.bibtex.mutateAsync(value));
      else if (method === "ris") setPreview(await imp.ris.mutateAsync(value));
      else if (method === "manual") {
        setPreview(await imp.preview.mutateAsync({
          method,
          manual: {
            title: manual.title.trim(),
            authors: manual.authors.split(",").map((s) => s.trim()).filter(Boolean),
            year: manual.year ? Number(manual.year) : undefined,
            venue: manual.venue.trim() || undefined,
            abstract: manual.abstract.trim() || undefined,
          },
        }));
      } else {
        setPreview(await imp.preview.mutateAsync({ method, value: value.trim() }));
      }
    } catch { /* toast + sign-in prompt handled in hook */ }
  };
  const confirm = async () => {
    if (!preview) return;
    try {
      await imp.confirm.mutateAsync(preview.confirmPayload);
      onClose();
    } catch { /* handled in hook */ }
  };

  return (
    <DrawerShell title="Import paper" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Import method">
          {([["doi", "DOI"], ["arxiv", "arXiv ID"], ["url", "URL"], ["manual", "Manual"],
            ["bibtex", "BibTeX"], ["ris", "RIS"]] as const).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={method === id}
              onClick={() => { setMethod(id); setPreview(null); }}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${method === id
                ? "bg-primary-filled text-white" : "bg-surface-subtle text-muted hover:text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
        {method === "manual" ? (
          <div className="space-y-3">
            <Field label="Title">
              <input value={manual.title} required
                onChange={(e) => setManual({ ...manual, title: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Authors (comma separated)">
              <input value={manual.authors}
                onChange={(e) => setManual({ ...manual, authors: e.target.value })} className={inputCls} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Year">
                <input inputMode="numeric" value={manual.year}
                  onChange={(e) => setManual({ ...manual, year: e.target.value.replace(/[^0-9]/g, "") })}
                  className={inputCls} />
              </Field>
              <Field label="Venue">
                <input value={manual.venue}
                  onChange={(e) => setManual({ ...manual, venue: e.target.value })} className={inputCls} />
              </Field>
            </div>
            <Field label="Abstract">
              <textarea value={manual.abstract} rows={4}
                onChange={(e) => setManual({ ...manual, abstract: e.target.value })} className={inputCls} />
            </Field>
          </div>
        ) : method === "bibtex" || method === "ris" ? (
          <Field label={method === "bibtex" ? "BibTeX entries" : "RIS records"}>
            <textarea value={value} onChange={(e) => setValue(e.target.value)} rows={10}
              placeholder={method === "bibtex" ? "@article{…}" : "TY  - JOUR\nTI  - …\nER  -"}
              className={`${inputCls} font-mono`} />
          </Field>
        ) : (
          <Field label={method === "doi" ? "DOI" : method === "arxiv" ? "arXiv ID" : "Paper URL"}>
            <input value={value} onChange={(e) => setValue(e.target.value)}
              placeholder={method === "doi" ? "10.48550/arXiv.1706.03762"
                : method === "arxiv" ? "1706.03762" : "https://…"}
              className={inputCls} />
          </Field>
        )}
        <p className="text-xs text-muted">
          Preview first — nothing is added until you confirm. PDFs are uploaded
          from the paper page after import; metadata-only papers keep their
          external open-access link.
        </p>
        <Btn variant="primary"
          disabled={busy || (method !== "manual" && !value.trim()) || (method === "manual" && !manual.title.trim())}
          onClick={() => void runPreview()}>
          {busy ? "Working…" : "Preview import"}
        </Btn>

        {preview ? (
          <div className="space-y-3 rounded-2xl border border-border bg-surface-subtle p-4">
            {preview.duplicate ? (
              <p className="rounded-lg bg-warning-soft p-3 text-sm text-warning-strong" role="alert">
                Possible duplicate: a matching paper already exists in the catalogue
                {preview.papers[0]?.duplicateOf ? ` (existing record ${preview.papers[0].duplicateOf})` : ""}.
                Confirming will link to the existing record instead of creating a copy.
              </p>
            ) : null}
            {preview.message ? <p className="text-sm text-muted">{preview.message}</p> : null}
            {preview.papers.length === 0 ? (
              <p className="text-sm text-muted">
                No paper metadata could be resolved from that input. Check it and try again.
              </p>
            ) : preview.papers.map((p, i) => (
              <div key={p.id || i} className="rounded-xl bg-surface p-3">
                <p className="font-medium text-ink">{p.title}</p>
                <p className="text-sm text-muted">
                  {p.authors.join(", ")}{p.year ? ` · ${p.year}` : ""}{p.venue ? ` · ${p.venue}` : ""}
                </p>
                <PaperMeta p={p} />
                {p.doi ? <p className="mt-1 text-xs text-muted">DOI: {p.doi}</p> : null}
                {p.arxivId ? <p className="text-xs text-muted">arXiv: {p.arxivId}</p> : null}
              </div>
            ))}
            {preview.needsConfirm && preview.papers.length ? (
              <div className="flex gap-2">
                <Btn variant="primary" disabled={busy} onClick={() => void confirm()}>Confirm import</Btn>
                <Btn onClick={() => setPreview(null)}>Discard preview</Btn>
              </div>
            ) : preview.papers.length ? (
              <p className="text-sm text-success-strong">Imported. Find it in your library.</p>
            ) : null}
          </div>
        ) : null}
      </div>
    </DrawerShell>
  );
}
