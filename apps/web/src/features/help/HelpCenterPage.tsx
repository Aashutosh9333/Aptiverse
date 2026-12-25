"use client";
// P32 Help & Support (B11): fully server-backed. Public help/policies/
// status are free for guests; tickets are private to the requester
// (account or guest recovery token). No sample data anywhere.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LifeBuoy, Search } from "lucide-react";
import { ApiError, authApi } from "@/lib/api";
import { Blocks, tableOfContents } from "./blocks";
import {
  downloadTicketAttachment, helpApi, uploadTicketAttachment,
  type HelpArticleSummary, type TicketSummary,
} from "./services/help.api";

type View =
  | { kind: "overview" } | { kind: "knowledge" } | { kind: "faqs" }
  | { kind: "requests" } | { kind: "policies" } | { kind: "status" }
  | { kind: "category"; slug: string } | { kind: "article"; slug: string }
  | { kind: "policy"; slug: string } | { kind: "ticket"; id: string }
  | { kind: "search"; q: string } | { kind: "appeals" } | { kind: "privacy" }
  | { kind: "not-found"; slug: string };

const POLICY_SLUGS = [
  "terms", "privacy", "cookies", "community-guidelines", "acceptable-use",
  "copyright", "recruitment-guidelines", "ai-policy", "accessibility",
];
const TICKET_CATEGORIES = [
  "account", "security", "learning", "project", "review", "portfolio",
  "recruitment", "technical", "privacy", "bug", "feature", "other",
];

function Btn(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "soft" | "default" }) {
  const { variant = "default", className = "", ...rest } = props;
  const styles = {
    default: "border border-border bg-surface text-ink hover:bg-surface-subtle",
    primary: "bg-primary-filled text-white hover:bg-primary-strong",
    soft: "bg-pill text-primary-strong hover:opacity-90",
  } as const;
  return <button {...rest} className={`inline-flex items-center justify-center gap-2 rounded-[10px] px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${styles[variant]} ${className}`} />;
}
function Badge({ tone = "muted", children }: { tone?: "success" | "warning" | "error" | "muted" | "primary"; children: ReactNode }) {
  const styles = {
    success: "bg-success-soft text-success-strong", warning: "bg-warning-soft text-warning-strong",
    error: "bg-error-soft text-error-strong", muted: "bg-surface-subtle text-muted",
    primary: "bg-pill text-primary-strong",
  } as const;
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[tone]}`}>{children}</span>;
}
function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-border bg-surface p-5 ${className}`}>{children}</section>;
}
const inputCls = "w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary";
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink">{label}</span>
      {children}
    </label>
  );
}
function StateBox({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <Card className="text-center">
      <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
      {body ? <p className="mx-auto mt-2 max-w-xl text-sm text-muted">{body}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </Card>
  );
}
function QueryState({ isLoading, error, retry }: { isLoading: boolean; error: unknown; retry: () => void }) {
  if (isLoading) return <StateBox title="Loading…" body="Fetching live data from the server." />;
  if (error) {
    const message = error instanceof ApiError ? error.message : "Something went wrong.";
    return <StateBox title="Could not load this section" body={message}
      action={<Btn variant="primary" onClick={retry}>Retry</Btn>} />;
  }
  return null;
}
const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";
const statusLabel = (s: string) => s.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const statusTone = (s: string): "success" | "warning" | "error" | "muted" | "primary" =>
  s === "RESOLVED" || s === "operational" ? "success"
  : s === "CLOSED" ? "muted"
  : s === "WAITING_USER" || s === "degraded" || s === "maintenance" ? "warning"
  : s === "outage" ? "error" : "primary";

export function HelpCenterPage({ slug }: { slug: string }) {
  const [view, setView] = useState<View>({ kind: "overview" });
  const [toast, setToast] = useState("");
  const [drawer, setDrawer] = useState<null | "create" | "report">(null);
  const [createCategory, setCreateCategory] = useState("other");
  const me = useQuery({ queryKey: ["me"], queryFn: authApi.me, retry: false });
  const signedIn = Boolean(me.data?.user);

  const navigate = (next: View, urlSlug?: string) => {
    setView(next);
    if (typeof window !== "undefined" && urlSlug) {
      window.history.pushState(null, "", `/info/${urlSlug}`);
    }
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    const s = slug.toLowerCase();
    if (["help", "overview", "guest", "public"].includes(s)) setView({ kind: "overview" });
    else if (["knowledge-base", "knowledge"].includes(s)) setView({ kind: "knowledge" });
    else if (["faq", "faqs"].includes(s)) setView({ kind: "faqs" });
    else if (["support", "contact", "requests", "support-requests"].includes(s)) setView({ kind: "requests" });
    else if (s === "policies") setView({ kind: "policies" });
    else if (["status", "platform-status"].includes(s)) setView({ kind: "status" });
    else if (["appeals", "appeal"].includes(s)) setView({ kind: "appeals" });
    else if (s === "privacy") setView({ kind: "privacy" });
    else if (POLICY_SLUGS.includes(s)) setView({ kind: "policy", slug: s });
    else setView({ kind: "article", slug: s }); // dynamic: article → category → policy → not-found
  }, [slug]);

  const tabs: { id: View["kind"]; label: string; slug: string }[] = [
    { id: "overview", label: "Overview", slug: "help" },
    { id: "knowledge", label: "Knowledge Base", slug: "knowledge-base" },
    { id: "faqs", label: "FAQs", slug: "faq" },
    { id: "requests", label: "My Support Requests", slug: "support" },
    { id: "policies", label: "Policies", slug: "policies" },
    { id: "status", label: "Platform Status", slug: "status" },
  ];
  const activeTab = view.kind === "category" || view.kind === "article" || view.kind === "search" ? "knowledge"
    : view.kind === "ticket" ? "requests"
    : view.kind === "policy" || view.kind === "privacy" ? "policies"
    : view.kind;

  const openCreate = (category = "other") => { setCreateCategory(category); setDrawer("create"); };

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <button onClick={() => navigate({ kind: "overview" }, "help")} className="flex items-center gap-3 text-left">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-filled text-white"><LifeBuoy className="h-5 w-5" /></span>
            <span>
              <span className="block font-display text-lg font-bold leading-tight text-ink">Aptiverse Help &amp; Support</span>
              <span className="block text-xs text-muted">Documentation, policies and support</span>
            </span>
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill onOpen={() => navigate({ kind: "status" }, "status")} />
            {!signedIn && !me.isLoading ? (
              <Link href="/" className="rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-medium text-white">Sign in</Link>
            ) : null}
            <Btn onClick={() => navigate({ kind: "requests" }, "support")}>My Support Requests</Btn>
            <Btn variant="primary" onClick={() => openCreate()}>Contact Support</Btn>
          </div>
        </div>
      </header>
      <main id="main-content" className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-bold text-ink">Help &amp; Support</h1>
          <p className="mt-1 text-sm text-muted">
            Find answers, explore documentation and get help with Aptiverse.
            {!signedIn && !me.isLoading ? " You are browsing as a guest — public documentation and policies are fully available." : ""}
          </p>
        </div>
        {view.kind === "overview" ? <SearchHero onSearch={(q) => navigate({ kind: "search", q })} /> : null}
        <nav className="mt-6 flex gap-1 overflow-x-auto border-b border-border" aria-label="Help sections">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => navigate({ kind: t.id } as View, t.slug)}
              aria-current={activeTab === t.id ? "page" : undefined}
              className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium ${activeTab === t.id ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="pt-8">
          {view.kind === "overview" ? (
            <Overview signedIn={signedIn} navigate={navigate} openCreate={openCreate}
              openReport={() => setDrawer("report")} />
          ) : null}
          {view.kind === "knowledge" ? <Knowledge navigate={navigate} /> : null}
          {view.kind === "category" ? <CategoryView slug={view.slug} navigate={navigate} /> : null}
          {view.kind === "article" ? <ArticleView slug={view.slug} navigate={navigate} signedIn={signedIn} /> : null}
          {view.kind === "faqs" ? <FaqView navigate={navigate} /> : null}
          {view.kind === "search" ? <SearchView key={view.q} initialQ={view.q} navigate={navigate} /> : null}
          {view.kind === "requests" ? (
            <Requests signedIn={signedIn} navigate={navigate} openCreate={openCreate} setToast={setToast} />
          ) : null}
          {view.kind === "ticket" ? <TicketView id={view.id} navigate={navigate} setToast={setToast} /> : null}
          {view.kind === "policies" ? <Policies navigate={navigate} signedIn={signedIn} /> : null}
          {view.kind === "policy" ? <PolicyView slug={view.slug} navigate={navigate} signedIn={signedIn} setToast={setToast} /> : null}
          {view.kind === "privacy" ? <PrivacyView navigate={navigate} signedIn={signedIn} setToast={setToast} /> : null}
          {view.kind === "status" ? <StatusView /> : null}
          {view.kind === "appeals" ? <AppealsView signedIn={signedIn} setToast={setToast} /> : null}
          {view.kind === "not-found" ? (
            <StateBox title="Page not found" body={`No published help article, category or policy exists at “${view.slug}”.`}
              action={<Btn variant="primary" onClick={() => navigate({ kind: "overview" }, "help")}>Back to Help</Btn>} />
          ) : null}
        </div>
      </main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted sm:px-6">
          <button className="hover:text-ink" onClick={() => navigate({ kind: "policy", slug: "terms" }, "terms")}>Terms</button>
          <button className="hover:text-ink" onClick={() => navigate({ kind: "privacy" }, "privacy")}>Privacy</button>
          <button className="hover:text-ink" onClick={() => navigate({ kind: "policy", slug: "cookies" }, "cookies")}>Cookies</button>
          <button className="hover:text-ink" onClick={() => navigate({ kind: "policy", slug: "community-guidelines" }, "community-guidelines")}>Community Guidelines</button>
          <button className="hover:text-ink" onClick={() => navigate({ kind: "status" }, "status")}>Status</button>
          <button className="hover:text-ink" onClick={() => navigate({ kind: "appeals" }, "appeals")}>Appeals</button>
          <span className="ml-auto">Help content is published guidance; policies show their effective version and legal-review status.</span>
        </div>
      </footer>
      {drawer === "create" ? (
        <CreateTicketDrawer signedIn={signedIn} initialCategory={createCategory}
          onClose={() => setDrawer(null)} navigate={navigate} setToast={setToast} />
      ) : null}
      {drawer === "report" ? (
        <ReportDrawer signedIn={signedIn} onClose={() => setDrawer(null)} setToast={setToast} />
      ) : null}
      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm text-canvas shadow-lg" role="status">
          {toast}
          <button onClick={() => setToast("")} aria-label="Dismiss" className="opacity-70 hover:opacity-100">✕</button>
        </div>
      ) : null}
    </div>
  );
}

type Navigate = (view: View, slug?: string) => void;

function StatusPill({ onOpen }: { onOpen: () => void }) {
  const status = useQuery({ queryKey: ["help-status"], queryFn: helpApi.status, retry: false });
  if (!status.data) return null;
  const overall = status.data.item.overall;
  return (
    <button onClick={onOpen} aria-label="Open platform status">
      <Badge tone={statusTone(overall)}>● {statusLabel(overall)}</Badge>
    </button>
  );
}

function SearchHero({ onSearch }: { onSearch: (q: string) => void }) {
  const [q, setQ] = useState("");
  return (
    <form
      className="rounded-2xl border border-border bg-surface p-5"
      onSubmit={(e) => { e.preventDefault(); if (q.trim()) onSearch(q.trim()); }}
    >
      <label htmlFor="help-search" className="font-display text-lg font-bold text-ink">How can we help?</label>
      <div className="mt-3 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input id="help-search" value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="Search articles, FAQs and policies…" className={`${inputCls} pl-9`} />
        </div>
        <Btn variant="primary" type="submit">Search</Btn>
      </div>
    </form>
  );
}

function ArticleCard({ article, navigate }: { article: HelpArticleSummary; navigate: Navigate }) {
  return (
    <button onClick={() => navigate({ kind: "article", slug: article.slug }, article.slug)}
      className="w-full rounded-2xl border border-border bg-surface p-5 text-left transition hover:border-primary">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="primary">{article.category.title}</Badge>
        {article.featured ? <Badge tone="success">Featured</Badge> : null}
        <span className="text-xs text-muted">{article.readingMinutes} min read · Updated {fmtDate(article.updatedAt)}</span>
      </div>
      <h3 className="mt-2 font-display font-bold text-ink">{article.title}</h3>
      <p className="mt-1 text-sm text-muted">{article.summary}</p>
    </button>
  );
}

function Overview({ signedIn, navigate, openCreate, openReport }: {
  signedIn: boolean; navigate: Navigate;
  openCreate: (category?: string) => void; openReport: () => void;
}) {
  const overview = useQuery({ queryKey: ["help-overview"], queryFn: helpApi.overview, retry: false });
  if (overview.isLoading || overview.error)
    return <QueryState isLoading={overview.isLoading} error={overview.error} retry={() => overview.refetch()} />;
  const data = overview.data!.item;
  return (
    <div className="space-y-8">
      <section aria-label="Help categories">
        <h2 className="mb-3 font-display text-xl font-bold text-ink">Browse by topic</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.categories.map((c) => (
            <button key={c.id} onClick={() => navigate({ kind: "category", slug: c.slug }, c.slug)}
              className="rounded-2xl border border-border bg-surface p-5 text-left transition hover:border-primary">
              <h3 className="font-display font-bold text-ink">{c.title}</h3>
              <p className="mt-1 text-sm text-muted">{c.description}</p>
              <p className="mt-2 text-xs text-muted">{c.articleCount} published article{c.articleCount === 1 ? "" : "s"}</p>
            </button>
          ))}
        </div>
      </section>
      {data.featured.length ? (
        <section aria-label="Featured articles">
          <h2 className="mb-3 font-display text-xl font-bold text-ink">Featured guides</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {data.featured.map((a) => <ArticleCard key={a.id} article={a} navigate={navigate} />)}
          </div>
        </section>
      ) : null}
      {data.popular.length ? (
        <section aria-label="Popular articles">
          <h2 className="mb-1 font-display text-xl font-bold text-ink">Popular</h2>
          <p className="mb-3 text-xs text-muted">{data.popularBasis}</p>
          <div className="grid gap-4 md:grid-cols-2">
            {data.popular.map((a) => <ArticleCard key={a.id} article={a} navigate={navigate} />)}
          </div>
        </section>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg font-bold text-ink">Contact support</h2>
          <p className="mt-1 text-sm text-muted">
            Create a private ticket for account, learning, project, review, portfolio,
            recruitment, technical or privacy help. Bug reports and feature requests
            use the same private flow.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Btn variant="primary" onClick={() => openCreate()}>Create ticket</Btn>
            <Btn onClick={() => openCreate("bug")}>Report a bug</Btn>
            <Btn onClick={() => openCreate("feature")}>Request a feature</Btn>
            <Btn onClick={openReport}>Report a concern</Btn>
          </div>
          {!signedIn ? <p className="mt-3 text-xs text-muted">Guests receive a one-time recovery token for their ticket.</p> : null}
        </Card>
        <Card>
          <h2 className="font-display text-lg font-bold text-ink">Frequently asked</h2>
          <div className="mt-2 space-y-2">
            {data.faqs.slice(0, 4).map((f) => (
              <button key={f.id} onClick={() => navigate({ kind: "faqs" }, "faq")}
                className="block w-full rounded-[10px] px-2 py-1 text-left text-sm text-ink hover:bg-surface-subtle">
                {f.question}
              </button>
            ))}
          </div>
          <Btn variant="soft" className="mt-3" onClick={() => navigate({ kind: "faqs" }, "faq")}>All FAQs</Btn>
        </Card>
      </div>
    </div>
  );
}

function Knowledge({ navigate }: { navigate: Navigate }) {
  const [category, setCategory] = useState<string | undefined>(undefined);
  const categories = useQuery({ queryKey: ["help-categories"], queryFn: helpApi.categories, retry: false });
  const articles = useQuery({
    queryKey: ["help-articles", category], queryFn: () => helpApi.articles(category), retry: false,
  });
  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <aside aria-label="Categories">
        <Card>
          <h2 className="font-display font-bold text-ink">Categories</h2>
          <div className="mt-2 space-y-1">
            <button onClick={() => setCategory(undefined)}
              className={`block w-full rounded-[10px] px-3 py-2 text-left text-sm ${!category ? "bg-pill text-primary-strong" : "text-ink hover:bg-surface-subtle"}`}>
              All articles
            </button>
            {(categories.data?.items ?? []).filter((c) => !c.parentId).map((c) => (
              <button key={c.id} onClick={() => setCategory(c.slug)}
                className={`flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-sm ${category === c.slug ? "bg-pill text-primary-strong" : "text-ink hover:bg-surface-subtle"}`}>
                <span>{c.title}</span><span className="text-xs text-muted">{c.articleCount}</span>
              </button>
            ))}
          </div>
        </Card>
      </aside>
      <div>
        {articles.isLoading || articles.error
          ? <QueryState isLoading={articles.isLoading} error={articles.error} retry={() => articles.refetch()} />
          : articles.data!.items.length === 0
            ? <StateBox title="No published articles here yet" body="Published guides will appear in this category." />
            : (
              <div className="grid gap-4 md:grid-cols-2">
                {articles.data!.items.map((a) => <ArticleCard key={a.id} article={a} navigate={navigate} />)}
              </div>
            )}
      </div>
    </div>
  );
}

function CategoryView({ slug, navigate }: { slug: string; navigate: Navigate }) {
  const query = useQuery({ queryKey: ["help-category", slug], queryFn: () => helpApi.category(slug), retry: false });
  if (query.isLoading || query.error)
    return <QueryState isLoading={query.isLoading} error={query.error} retry={() => query.refetch()} />;
  const { item, items } = query.data!;
  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <button className="hover:text-ink" onClick={() => navigate({ kind: "overview" }, "help")}>Help</button>
        {" / "}
        <button className="hover:text-ink" onClick={() => navigate({ kind: "knowledge" }, "knowledge-base")}>Knowledge Base</button>
        {" / "}<span className="text-ink">{item.title}</span>
      </nav>
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">{item.title}</h2>
        <p className="mt-1 text-sm text-muted">{item.description}</p>
      </div>
      {items.length === 0
        ? <StateBox title="No published articles here yet" />
        : <div className="grid gap-4 md:grid-cols-2">{items.map((a) => <ArticleCard key={a.id} article={a} navigate={navigate} />)}</div>}
    </div>
  );
}

function guestKey(): string {
  const existing = window.localStorage.getItem("aptiverse-help-guest-key");
  if (existing) return existing;
  const key = Array.from(crypto.getRandomValues(new Uint8Array(24)))
    .map((b) => b.toString(16).padStart(2, "0")).join("");
  window.localStorage.setItem("aptiverse-help-guest-key", key);
  return key;
}

function ArticleView({ slug, navigate, signedIn }: { slug: string; navigate: Navigate; signedIn: boolean }) {
  const article = useQuery({ queryKey: ["help-article", slug], queryFn: () => helpApi.article(slug), retry: false });
  const category = useQuery({
    queryKey: ["help-category", slug], queryFn: () => helpApi.category(slug), retry: false,
    enabled: article.isError,
  });
  const policy = useQuery({
    queryKey: ["policy", slug], queryFn: () => helpApi.policy(slug), retry: false,
    enabled: article.isError && category.isError,
  });
  const [comment, setComment] = useState("");
  const [feedbackDone, setFeedbackDone] = useState("");
  const feedback = useMutation({
    mutationFn: (helpful: boolean) =>
      helpApi.feedback(slug, helpful, comment, signedIn ? undefined : guestKey()),
    onSuccess: (data) => setFeedbackDone(data.message),
  });

  if (article.isLoading) return <QueryState isLoading error={null} retry={() => article.refetch()} />;
  if (article.isError) {
    if (category.data) return <CategoryView slug={slug} navigate={navigate} />;
    if (category.isLoading || policy.isLoading) return <QueryState isLoading error={null} retry={() => {}} />;
    if (policy.data) return <PolicyView slug={slug} navigate={navigate} signedIn={signedIn} setToast={() => {}} />;
    return (
      <StateBox title="Page not found"
        body={`No published help article, category or policy exists at “${slug}”.`}
        action={<Btn variant="primary" onClick={() => navigate({ kind: "overview" }, "help")}>Back to Help</Btn>} />
    );
  }
  const item = article.data!.item;
  const toc = tableOfContents(item.body);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
      <article>
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
          <button className="hover:text-ink" onClick={() => navigate({ kind: "overview" }, "help")}>Help</button>
          {" / "}
          <button className="hover:text-ink" onClick={() => navigate({ kind: "category", slug: item.category.slug }, item.category.slug)}>
            {item.category.title}
          </button>
          {" / "}<span className="text-ink">{item.title}</span>
        </nav>
        <h2 className="font-display text-3xl font-bold text-ink">{item.title}</h2>
        <p className="mt-2 text-muted">{item.summary}</p>
        <p className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
          <Badge tone="primary">{item.category.title}</Badge>
          <span>By {item.author}</span><span>·</span>
          <span>Updated {fmtDate(item.updatedAt)}</span><span>·</span>
          <span>{item.readingMinutes} min read</span><span>·</span>
          <span>Version {item.version}</span>
        </p>
        <div className="mt-6"><Blocks blocks={item.body} /></div>
        <Card className="mt-8">
          <h3 className="font-display font-bold text-ink">Was this article helpful?</h3>
          <p className="mt-1 text-xs text-muted">
            {item.feedback.helpful} helpful · {item.feedback.notHelpful} not helpful.
            Individual feedback is never shown publicly.
          </p>
          {feedbackDone ? <p className="mt-3 text-sm text-success-strong" role="status">{feedbackDone}</p> : (
            <>
              <div className="mt-3 flex gap-2">
                <Btn variant="soft" disabled={feedback.isPending} onClick={() => feedback.mutate(true)}>Yes, helpful</Btn>
                <Btn disabled={feedback.isPending} onClick={() => feedback.mutate(false)}>Not helpful</Btn>
              </div>
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2}
                placeholder="Optional comment (sent with your rating above)" className={`${inputCls} mt-3`} />
              {feedback.isError ? <p className="mt-2 text-sm text-error-strong">Feedback could not be saved. Retry.</p> : null}
            </>
          )}
        </Card>
        {item.related.length ? (
          <section className="mt-8" aria-label="Related articles">
            <h3 className="mb-3 font-display text-lg font-bold text-ink">Related articles</h3>
            <div className="grid gap-4 md:grid-cols-2">
              {item.related.map((a) => <ArticleCard key={a.id} article={a} navigate={navigate} />)}
            </div>
          </section>
        ) : null}
      </article>
      {toc.length ? (
        <aside className="hidden lg:block" aria-label="On this page">
          <Card className="sticky top-6">
            <h3 className="font-display font-bold text-ink">On this page</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {toc.map((entry) => (
                <li key={entry.id}>
                  <a href={`#section-${entry.id}`} className="text-muted hover:text-ink">{entry.title}</a>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      ) : null}
    </div>
  );
}

function FaqView({ navigate }: { navigate: Navigate }) {
  const faqs = useQuery({ queryKey: ["help-faqs"], queryFn: helpApi.faqs, retry: false });
  const [open, setOpen] = useState<string | null>(null);
  const groups = useMemo(() => {
    const map = new Map<string, NonNullable<typeof faqs.data>["items"]>();
    for (const f of faqs.data?.items ?? []) {
      const key = f.category?.title ?? "General";
      map.set(key, [...(map.get(key) ?? []), f]);
    }
    return [...map.entries()];
  }, [faqs.data]);
  if (faqs.isLoading || faqs.error)
    return <QueryState isLoading={faqs.isLoading} error={faqs.error} retry={() => faqs.refetch()} />;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <h2 className="font-display text-2xl font-bold text-ink">Frequently asked questions</h2>
      {groups.map(([group, items]) => (
        <section key={group} aria-label={group}>
          <h3 className="mb-2 font-display text-lg font-bold text-ink">{group}</h3>
          <div className="divide-y divide-border rounded-2xl border border-border bg-surface">
            {items.map((f) => {
              const expanded = open === f.id;
              return (
                <div key={f.id}>
                  <button aria-expanded={expanded} aria-controls={`faq-${f.id}`}
                    onClick={() => setOpen(expanded ? null : f.id)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left font-medium text-ink">
                    {f.question}<span aria-hidden="true">{expanded ? "−" : "+"}</span>
                  </button>
                  {expanded ? (
                    <div id={`faq-${f.id}`} className="px-5 pb-4 text-sm leading-6 text-muted">
                      <p>{f.answer}</p>
                      {f.relatedArticle ? (
                        <button className="mt-2 font-medium text-primary hover:underline"
                          onClick={() => navigate({ kind: "article", slug: f.relatedArticle!.slug }, f.relatedArticle!.slug)}>
                          Read: {f.relatedArticle.title}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function SearchView({ initialQ, navigate }: { initialQ: string; navigate: Navigate }) {
  const [q, setQ] = useState(initialQ);
  const [submitted, setSubmitted] = useState(initialQ);
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const categories = useQuery({ queryKey: ["help-categories"], queryFn: helpApi.categories, retry: false });
  const results = useQuery({
    queryKey: ["help-search", submitted, type, category],
    queryFn: () => helpApi.search(submitted, type || undefined, category || undefined),
    retry: false, enabled: submitted.length > 0,
  });
  const open = (hit: { type: string; slug: string }) => {
    if (hit.type === "article") navigate({ kind: "article", slug: hit.slug }, hit.slug);
    else if (hit.type === "policy") navigate({ kind: "policy", slug: hit.slug }, hit.slug);
    else navigate({ kind: "faqs" }, "faq");
  };
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <form onSubmit={(e) => { e.preventDefault(); setSubmitted(q.trim()); }} className="flex flex-wrap gap-2">
        <input aria-label="Search help" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputCls} flex-1`} />
        <select aria-label="Result type" value={type} onChange={(e) => setType(e.target.value)} className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink">
          <option value="">All types</option><option value="article">Articles</option>
          <option value="faq">FAQs</option><option value="policy">Policies</option>
        </select>
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink">
          <option value="">All categories</option>
          {(categories.data?.items ?? []).map((c) => <option key={c.id} value={c.slug}>{c.title}</option>)}
        </select>
        <Btn variant="primary" type="submit">Search</Btn>
      </form>
      {results.isLoading || results.error
        ? <QueryState isLoading={results.isLoading} error={results.error} retry={() => results.refetch()} />
        : results.data!.items.length === 0 ? (
          <StateBox title={`No results for “${submitted}”`}
            body="Try different terms, or browse the knowledge base. Only published articles, FAQs and effective policies are searchable."
            action={results.data!.suggestions.length ? (
              <div className="flex flex-wrap justify-center gap-2">
                {results.data!.suggestions.map((s) => (
                  <Btn key={s.slug} variant="soft" onClick={() => open(s)}>{s.title}</Btn>
                ))}
              </div>
            ) : undefined} />
        ) : (
          <div className="space-y-3">
            {results.data!.items.map((hit) => (
              <button key={`${hit.type}-${hit.id}`} onClick={() => open(hit)}
                className="w-full rounded-2xl border border-border bg-surface p-5 text-left transition hover:border-primary">
                <div className="flex gap-2"><Badge tone="primary">{hit.type}</Badge><Badge>{hit.category}</Badge></div>
                <h3 className="mt-2 font-display font-bold text-ink">{hit.title}</h3>
                <p className="mt-1 text-sm text-muted">{hit.snippet}</p>
              </button>
            ))}
          </div>
        )}
    </div>
  );
}

function guestTokenFor(ticketId: string): string | undefined {
  try { return window.sessionStorage.getItem(`aptiverse-ticket-${ticketId}`) ?? undefined; }
  catch { return undefined; }
}

function Requests({ signedIn, navigate, openCreate, setToast }: {
  signedIn: boolean; navigate: Navigate;
  openCreate: (category?: string) => void; setToast: (t: string) => void;
}) {
  const tickets = useQuery({
    queryKey: ["my-tickets"], queryFn: helpApi.myTickets, retry: false, enabled: signedIn,
  });
  const [guestId, setGuestId] = useState("");
  const [guestToken, setGuestToken] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const filtered = (tickets.data?.items ?? []).filter(
    (t) => statusFilter === "all" || t.status === statusFilter);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">My Support Requests</h2>
          <p className="mt-1 text-sm text-muted">Tickets are private to you and scoped support staff.</p>
        </div>
        <div className="flex gap-2">
          <Btn onClick={() => openCreate("bug")}>Report a bug</Btn>
          <Btn onClick={() => openCreate("feature")}>Request a feature</Btn>
          <Btn variant="primary" onClick={() => openCreate()}>New ticket</Btn>
        </div>
      </div>
      {signedIn ? (
        tickets.isLoading || tickets.error
          ? <QueryState isLoading={tickets.isLoading} error={tickets.error} retry={() => tickets.refetch()} />
          : (
            <>
              <select aria-label="Ticket status" value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink">
                <option value="all">All statuses</option>
                {["OPEN", "ASSIGNED", "IN_PROGRESS", "WAITING_USER", "WAITING_INTERNAL", "RESOLVED", "CLOSED"]
                  .map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>
              {filtered.length === 0
                ? <StateBox title="No tickets yet" body="Create a ticket and the conversation will appear here." />
                : (
                  <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
                    <table className="w-full text-left text-sm">
                      <thead><tr className="border-b border-border text-muted">
                        <th className="px-4 py-3 font-medium">Ticket</th><th className="px-4 py-3 font-medium">Category</th>
                        <th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Updated</th>
                      </tr></thead>
                      <tbody>
                        {filtered.map((t) => (
                          <tr key={t.id} className="cursor-pointer border-b border-border last:border-0 hover:bg-surface-subtle"
                            onClick={() => navigate({ kind: "ticket", id: t.id })}>
                            <td className="px-4 py-3">
                              <span className="font-medium text-ink">{t.subject}</span>
                              <span className="block text-xs text-muted">{t.publicId}{t.unread ? " · unread reply" : ""}</span>
                            </td>
                            <td className="px-4 py-3 text-muted">{statusLabel(t.category)}</td>
                            <td className="px-4 py-3"><Badge tone={statusTone(t.status)}>{statusLabel(t.status)}</Badge></td>
                            <td className="px-4 py-3 text-muted">{fmtDate(t.updatedAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
            </>
          )
      ) : (
        <Card className="mx-auto max-w-xl">
          <h3 className="font-display text-lg font-bold text-ink">Guest ticket access</h3>
          <p className="mt-1 text-sm text-muted">
            Enter the ticket ID and the recovery token shown when you created it.
            The ticket number alone does not grant access.
          </p>
          <form className="mt-4 space-y-3" onSubmit={(e) => {
            e.preventDefault();
            if (!guestId.trim() || !guestToken.trim()) return;
            window.sessionStorage.setItem(`aptiverse-ticket-${guestId.trim()}`, guestToken.trim());
            navigate({ kind: "ticket", id: guestId.trim() });
          }}>
            <Field label="Ticket ID"><input value={guestId} onChange={(e) => setGuestId(e.target.value)} className={inputCls} required /></Field>
            <Field label="Recovery token"><input value={guestToken} onChange={(e) => setGuestToken(e.target.value)} className={inputCls} required /></Field>
            <Btn variant="primary" type="submit">Open ticket</Btn>
          </form>
          <p className="mt-3 text-xs text-muted">
            Signed-in users see all their tickets here. <Link href="/" className="text-primary hover:underline">Sign in</Link>
          </p>
          <button className="mt-2 text-xs text-muted underline" onClick={() => setToast("Lost guest tokens cannot be recovered; create a new ticket referencing the old number.")}>
            Lost your token?
          </button>
        </Card>
      )}
    </div>
  );
}

function TicketView({ id, navigate, setToast }: {
  id: string; navigate: Navigate; setToast: (t: string) => void;
}) {
  const queryClient = useQueryClient();
  const [token] = useState(() => (typeof window !== "undefined" ? guestTokenFor(id) : undefined));
  const ticket = useQuery({
    queryKey: ["ticket", id], queryFn: () => helpApi.ticket(id, token), retry: false,
  });
  const [reply, setReply] = useState("");
  const [rating, setRating] = useState(5);
  const [ratingComment, setRatingComment] = useState("");
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["ticket", id] });
    queryClient.invalidateQueries({ queryKey: ["my-tickets"] });
  };
  const replyMutation = useMutation({
    mutationFn: () => helpApi.replyTicket(id, reply.trim(), token),
    onSuccess: () => { setReply(""); refresh(); setToast("Reply sent."); },
  });
  const action = useMutation({
    mutationFn: async (kind: "reopen" | "close" | "satisfaction") => {
      if (kind === "reopen") return helpApi.reopenTicket(id, "I still need help with this issue.", token);
      if (kind === "close") return helpApi.closeTicket(id, token);
      return helpApi.satisfaction(id, rating, ratingComment, token);
    },
    onSuccess: () => { refresh(); setToast("Ticket updated."); },
  });
  if (ticket.isLoading || ticket.error)
    return <QueryState isLoading={ticket.isLoading} error={ticket.error} retry={() => ticket.refetch()} />;
  const item = ticket.data!.item;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <button className="text-sm text-primary hover:underline" onClick={() => navigate({ kind: "requests" }, "support")}>
        ← My Support Requests
      </button>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={statusTone(item.status)}>{statusLabel(item.status)}</Badge>
          <Badge>{statusLabel(item.category)}</Badge>
          <span className="text-xs text-muted">{item.publicId} · Created {fmtDate(item.createdAt)}</span>
        </div>
        <h2 className="mt-2 font-display text-2xl font-bold text-ink">{item.subject}</h2>
        {item.resolutionSummary ? (
          <p className="mt-2 rounded-xl bg-success-soft p-3 text-sm text-success-strong">
            Resolution: {item.resolutionSummary}
          </p>
        ) : null}
      </div>
      <section aria-label="Conversation" className="space-y-3">
        {item.messages.map((m) => (
          <Card key={m.id} className={m.authorKind === "agent" ? "border-primary" : ""}>
            <p className="flex flex-wrap gap-2 text-xs text-muted">
              <span className="font-medium text-ink">{m.author}</span>
              <span>{fmtDate(m.createdAt)}</span>
              {m.editedAt ? <span>edited</span> : null}
            </p>
            <p className="mt-2 whitespace-pre-wrap leading-6 text-ink">{m.body}</p>
            {m.attachments.length ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {m.attachments.map((a) => (
                  <Btn key={a.id} onClick={() => downloadTicketAttachment(id, a.id, a.fileName, token)
                    .catch(() => setToast("Attachment download failed."))}>
                    {a.fileName} ({Math.ceil(a.sizeBytes / 1024)} KB)
                  </Btn>
                ))}
              </div>
            ) : null}
          </Card>
        ))}
      </section>
      {item.events.length ? (
        <Card>
          <h3 className="font-display font-bold text-ink">Timeline</h3>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {item.events.map((e, i) => (
              <li key={i}>{statusLabel(e.type)}{e.toStatus ? ` → ${statusLabel(e.toStatus)}` : ""} · {fmtDate(e.at)}</li>
            ))}
          </ul>
        </Card>
      ) : null}
      {item.status !== "CLOSED" ? (
        <Card>
          <h3 className="font-display font-bold text-ink">Reply</h3>
          <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={4}
            className={`${inputCls} mt-2`} placeholder="Write a reply… (never include passwords or codes)" />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Btn variant="primary" disabled={reply.trim().length < 1 || replyMutation.isPending}
              onClick={() => replyMutation.mutate()}>Send reply</Btn>
            <label className="text-sm text-muted">
              Attach screenshot/PDF/log
              <input type="file" className="ml-2 text-sm" accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.log,.json,.csv"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    await uploadTicketAttachment(id, file, token);
                    refresh(); setToast("Attachment added privately to this ticket.");
                  } catch (err) {
                    setToast(err instanceof ApiError ? err.message : "Attachment upload failed.");
                  }
                }} />
            </label>
          </div>
          {replyMutation.isError ? <p className="mt-2 text-sm text-error-strong">Reply could not be sent. Retry.</p> : null}
        </Card>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {["RESOLVED", "CLOSED"].includes(item.status) ? (
          <Btn onClick={() => action.mutate("reopen")} disabled={action.isPending}>Reopen ticket</Btn>
        ) : (
          <Btn onClick={() => action.mutate("close")} disabled={action.isPending}>Close ticket</Btn>
        )}
      </div>
      {["RESOLVED", "CLOSED"].includes(item.status) ? (
        <Card>
          <h3 className="font-display font-bold text-ink">How was support?</h3>
          {item.satisfaction ? (
            <p className="mt-1 text-sm text-muted">
              You rated this {item.satisfaction.rating}/5{item.satisfaction.comment ? `: “${item.satisfaction.comment}”` : ""}.
              You can update your rating below.
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Satisfaction rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} role="radio" aria-checked={rating === n} onClick={() => setRating(n)}
                className={`h-9 w-9 rounded-full border text-sm font-medium ${rating === n ? "border-primary bg-pill text-primary-strong" : "border-border text-muted"}`}>
                {n}
              </button>
            ))}
          </div>
          <textarea value={ratingComment} onChange={(e) => setRatingComment(e.target.value)} rows={2}
            placeholder="Optional feedback" className={`${inputCls} mt-3`} />
          <Btn variant="soft" className="mt-3" disabled={action.isPending}
            onClick={() => action.mutate("satisfaction")}>Save rating</Btn>
        </Card>
      ) : null}
    </div>
  );
}

function DrawerShell({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" role="dialog" aria-modal="true" aria-label={title}>
      <div className="h-full w-full max-w-xl overflow-y-auto bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 py-1 text-muted hover:bg-surface-subtle">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function CreateTicketDrawer({ signedIn, initialCategory, onClose, navigate, setToast }: {
  signedIn: boolean; initialCategory: string; onClose: () => void;
  navigate: Navigate; setToast: (t: string) => void;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    subject: "", category: initialCategory, priority: "normal", message: "",
    pageUrl: "", browser: "", os: "", expectedBehavior: "", actualBehavior: "",
    stepsToReproduce: "", guestEmail: "", guestName: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<{ ticket: TicketSummary; token?: string; note?: string } | null>(null);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));
  const create = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = {
        subject: form.subject, category: form.category, priority: form.priority,
        message: form.message,
        ...(form.pageUrl ? { pageUrl: form.pageUrl } : {}),
        ...(form.browser ? { browser: form.browser } : {}),
        ...(form.os ? { os: form.os } : {}),
        ...(form.expectedBehavior ? { expectedBehavior: form.expectedBehavior } : {}),
        ...(form.actualBehavior ? { actualBehavior: form.actualBehavior } : {}),
        ...(form.stepsToReproduce ? { stepsToReproduce: form.stepsToReproduce } : {}),
        ...(!signedIn ? { guestEmail: form.guestEmail, guestName: form.guestName || undefined } : {}),
      };
      const created = await helpApi.createTicket(body);
      if (file) {
        await uploadTicketAttachment(created.item.id, file, created.guestToken)
          .catch(() => setToast("Ticket created, but the attachment was refused. Add it from the ticket page."));
      }
      return created;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["my-tickets"] });
      if (created.guestToken) {
        window.sessionStorage.setItem(`aptiverse-ticket-${created.item.id}`, created.guestToken);
        setResult({ ticket: created.item, token: created.guestToken, note: created.guestTokenNote });
      } else {
        onClose();
        navigate({ kind: "ticket", id: created.item.id });
        setToast(created.confirmation);
      }
    },
  });
  if (result) {
    return (
      <DrawerShell title="Ticket created" onClose={onClose}>
        <p className="text-sm text-ink">Ticket <strong>{result.ticket.publicId}</strong> created.</p>
        <p className="mt-3 text-sm text-muted">{result.note}</p>
        <div className="mt-3 break-all rounded-xl bg-surface-subtle p-3 font-mono text-xs text-ink">{result.token}</div>
        <p className="mt-2 text-xs text-muted">Ticket ID: {result.ticket.id}</p>
        <Btn variant="primary" className="mt-4" onClick={() => { onClose(); navigate({ kind: "ticket", id: result.ticket.id }); }}>
          Open ticket
        </Btn>
      </DrawerShell>
    );
  }
  return (
    <DrawerShell title="Contact Support" onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
        {!signedIn ? (
          <>
            <Field label="Email (for ticket recovery)"><input type="email" required value={form.guestEmail} onChange={set("guestEmail")} className={inputCls} /></Field>
            <Field label="Name (optional)"><input value={form.guestName} onChange={set("guestName")} className={inputCls} /></Field>
          </>
        ) : null}
        <Field label="Category">
          <select value={form.category} onChange={set("category")} className={inputCls}>
            {TICKET_CATEGORIES.map((c) => <option key={c} value={c}>{statusLabel(c)}</option>)}
          </select>
        </Field>
        <Field label="Subject"><input required minLength={3} value={form.subject} onChange={set("subject")} className={inputCls} /></Field>
        <Field label="Describe the issue">
          <textarea required minLength={10} rows={5} value={form.message} onChange={set("message")} className={inputCls}
            placeholder="What happened, and what did you expect? Never include passwords or codes." />
        </Field>
        {form.category === "bug" || form.category === "feature" ? (
          <>
            <Field label="Expected behaviour"><textarea rows={2} value={form.expectedBehavior} onChange={set("expectedBehavior")} className={inputCls} /></Field>
            <Field label="Actual behaviour"><textarea rows={2} value={form.actualBehavior} onChange={set("actualBehavior")} className={inputCls} /></Field>
            <Field label="Steps to reproduce"><textarea rows={3} value={form.stepsToReproduce} onChange={set("stepsToReproduce")} className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Browser"><input value={form.browser} onChange={set("browser")} className={inputCls} placeholder="e.g. Chrome 131" /></Field>
              <Field label="Operating system"><input value={form.os} onChange={set("os")} className={inputCls} placeholder="e.g. Windows 11" /></Field>
            </div>
          </>
        ) : null}
        <Field label="Page URL (optional)"><input value={form.pageUrl} onChange={set("pageUrl")} className={inputCls} placeholder="/learn/…" /></Field>
        <Field label="Priority">
          <select value={form.priority} onChange={set("priority")} className={inputCls}>
            <option value="low">Low</option><option value="normal">Normal</option>
            <option value="high">High</option><option value="critical">Critical</option>
          </select>
        </Field>
        <Field label="Attachment (optional screenshot/PDF/log, max 5 MB)">
          <input type="file" accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.log,.json,.csv"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm text-muted" />
        </Field>
        {create.isError ? (
          <p className="text-sm text-error-strong" role="alert">
            {create.error instanceof ApiError ? create.error.message : "Ticket could not be created."}
          </p>
        ) : null}
        <Btn variant="primary" type="submit" disabled={create.isPending} className="w-full">
          {create.isPending ? "Creating…" : "Create private ticket"}
        </Btn>
        <p className="text-xs text-muted">No response-time promise is made. Replies appear in your ticket conversation.</p>
      </form>
    </DrawerShell>
  );
}

function ReportDrawer({ signedIn, onClose, setToast }: {
  signedIn: boolean; onClose: () => void; setToast: (t: string) => void;
}) {
  const [form, setForm] = useState({ targetType: "user", targetId: "", category: "harassment", details: "" });
  const report = useMutation({
    mutationFn: () => helpApi.report(form),
    onSuccess: (data) => { onClose(); setToast(data.message); },
  });
  return (
    <DrawerShell title="Report a Concern" onClose={onClose}>
      {!signedIn ? (
        <StateBox title="Sign in to report" body="Reports need an account so moderators can protect reporter identity and follow up."
          action={<Link href="/" className="rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-medium text-white">Sign in</Link>} />
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); report.mutate(); }}>
          <Field label="What are you reporting?">
            <select value={form.targetType} onChange={(e) => setForm({ ...form, targetType: e.target.value })} className={inputCls}>
              {["user", "organization", "job", "portfolio", "resource", "project", "message", "learning_topic", "submission"]
                .map((t) => <option key={t} value={t}>{statusLabel(t)}</option>)}
            </select>
          </Field>
          <Field label="Target ID"><input required value={form.targetId} onChange={(e) => setForm({ ...form, targetId: e.target.value })} className={inputCls} /></Field>
          <Field label="Category">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
              {["spam", "harassment", "threat", "fraud", "impersonation", "privacy", "copyright", "misleading_job", "inappropriate", "malicious", "educational", "security", "other"]
                .map((c) => <option key={c} value={c}>{statusLabel(c)}</option>)}
            </select>
          </Field>
          <Field label="Details">
            <textarea rows={4} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} className={inputCls}
              placeholder="What happened? Your identity is not shown to the reported party." />
          </Field>
          {report.isError ? <p className="text-sm text-error-strong" role="alert">
            {report.error instanceof ApiError ? report.error.message : "Report could not be submitted."}</p> : null}
          <Btn variant="primary" type="submit" disabled={report.isPending} className="w-full">Submit report</Btn>
          <p className="text-xs text-muted">A human reviewer assesses every report; volume alone never triggers automatic action.</p>
        </form>
      )}
    </DrawerShell>
  );
}

function Policies({ navigate, signedIn }: { navigate: Navigate; signedIn: boolean }) {
  const policies = useQuery({ queryKey: ["policies"], queryFn: helpApi.policies, retry: false });
  const mine = useQuery({
    queryKey: ["my-acceptances"], queryFn: helpApi.myAcceptances, retry: false, enabled: signedIn,
  });
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Platform Policies</h2>
        <p className="mt-1 text-sm text-muted">
          Currently effective published versions only. Drafts are never public, and each
          policy shows its version, effective date and legal-review status.
        </p>
      </div>
      {mine.data?.outstanding.length ? (
        <Card className="border-warning">
          <h3 className="font-display font-bold text-ink">Acceptance needed</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {mine.data.outstanding.map((o) => (
              <li key={o.slug}>
                <button className="text-primary hover:underline" onClick={() => navigate({ kind: "policy", slug: o.slug }, o.slug)}>
                  {o.title} — version {o.versionNumber}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      {policies.isLoading || policies.error
        ? <QueryState isLoading={policies.isLoading} error={policies.error} retry={() => policies.refetch()} />
        : policies.data!.items.length === 0
          ? <StateBox title="No policies are published yet"
              body="Policy documents are being prepared and legally reviewed. Nothing is presented as effective until an authorized publisher publishes an approved version." />
          : (
            <div className="grid gap-4 md:grid-cols-2">
              {policies.data!.items.map((p) => (
                <button key={p.key} onClick={() => navigate({ kind: "policy", slug: p.slug }, p.slug)}
                  className="rounded-2xl border border-border bg-surface p-5 text-left transition hover:border-primary">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="primary">{statusLabel(p.category)}</Badge>
                    <Badge>Version {p.currentVersion.versionLabel}</Badge>
                    <span className="text-xs text-muted">Effective {fmtDate(p.currentVersion.effectiveAt)}</span>
                  </div>
                  <h3 className="mt-2 font-display font-bold text-ink">{p.title}</h3>
                  <p className="mt-1 text-sm text-muted">{p.summary}</p>
                </button>
              ))}
            </div>
          )}
      <Card>
        <h3 className="font-display font-bold text-ink">Privacy &amp; cookie choices</h3>
        <p className="mt-1 text-sm text-muted">
          Only the necessary sign-in cookie is implemented today. Optional categories
          default off and can be changed any time.
        </p>
        <Btn variant="soft" className="mt-3" onClick={() => navigate({ kind: "privacy" }, "privacy")}>
          Manage cookie choices
        </Btn>
      </Card>
    </div>
  );
}

function PolicyView({ slug, navigate, signedIn, setToast }: {
  slug: string; navigate: Navigate; signedIn: boolean; setToast: (t: string) => void;
}) {
  const queryClient = useQueryClient();
  const policy = useQuery({ queryKey: ["policy", slug], queryFn: () => helpApi.policy(slug), retry: false });
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const historical = useQuery({
    queryKey: ["policy-version", slug, selectedVersion],
    queryFn: () => helpApi.policyVersion(slug, selectedVersion!),
    retry: false, enabled: selectedVersion !== null,
  });
  const accept = useMutation({
    mutationFn: (versionNumber: number) => helpApi.acceptPolicy(slug, versionNumber),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["policy", slug] });
      queryClient.invalidateQueries({ queryKey: ["my-acceptances"] });
      setToast("Acceptance recorded for this exact version.");
    },
  });
  if (policy.isLoading) return <QueryState isLoading error={null} retry={() => policy.refetch()} />;
  if (policy.isError) {
    return (
      <StateBox title="Policy not published yet"
        body="This policy is still a draft pending legal review, or does not exist. Drafts are never presented as effective rules."
        action={<Btn variant="primary" onClick={() => navigate({ kind: "policies" }, "policies")}>All policies</Btn>} />
    );
  }
  const item = policy.data!.item;
  const shown = historical.data?.item ?? item.current;
  const toc = shown?.body ? tableOfContents(shown.body) : [];
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <article>
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
          <button className="hover:text-ink" onClick={() => navigate({ kind: "overview" }, "help")}>Help</button>
          {" / "}
          <button className="hover:text-ink" onClick={() => navigate({ kind: "policies" }, "policies")}>Policies</button>
          {" / "}<span className="text-ink">{item.title}</span>
        </nav>
        <h2 className="font-display text-3xl font-bold text-ink">{shown?.title ?? item.title}</h2>
        {shown ? (
          <p className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
            <Badge tone="primary">Version {shown.versionLabel}</Badge>
            <Badge tone={shown.state === "effective" ? "success" : "warning"}>{statusLabel(shown.state)}</Badge>
            <span>Published {fmtDate(shown.publishedAt)}</span><span>·</span>
            <span>Effective {fmtDate(shown.effectiveAt)}</span><span>·</span>
            <span>Legal review: {statusLabel(item.legalReviewStatus)}</span>
          </p>
        ) : null}
        {historical.data?.item.historical ? (
          <p className="mt-3 rounded-xl bg-warning-soft p-3 text-sm text-warning-strong">
            You are viewing a historical version. It is kept for reference and is not the current version.
          </p>
        ) : null}
        {item.upcoming && !historical.data ? (
          <p className="mt-3 rounded-xl bg-warning-soft p-3 text-sm text-warning-strong">
            Version {item.upcoming.versionLabel} is published and takes effect {fmtDate(item.upcoming.effectiveAt)}.
            Until then, the version below remains effective.
          </p>
        ) : null}
        {shown?.changeSummary ? <p className="mt-3 text-sm text-muted">Change summary: {shown.changeSummary}</p> : null}
        <div className="mt-6">{shown?.body ? <Blocks blocks={shown.body} /> : null}</div>
        {item.requiresAcceptance && item.current && !historical.data ? (
          <Card className="mt-8">
            <h3 className="font-display font-bold text-ink">Acceptance</h3>
            {item.myAcceptance ? (
              <p className="mt-1 text-sm text-success-strong">
                You accepted version {item.myAcceptance.versionNumber} on {fmtDate(item.myAcceptance.acceptedAt)}.
              </p>
            ) : signedIn ? (
              <>
                <label className="mt-3 flex items-start gap-2 text-sm text-ink">
                  <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-1" />
                  <span>
                    I have read and accept version {item.current.versionLabel} of the {item.title}.
                    This acceptance covers exactly this version and does not waive privacy,
                    recovery or appeal rights. Optional cookie choices are separate.
                  </span>
                </label>
                <Btn variant="primary" className="mt-3" disabled={!checked || accept.isPending}
                  onClick={() => accept.mutate(item.current!.versionNumber)}>
                  Accept version {item.current.versionLabel}
                </Btn>
                {accept.isError ? <p className="mt-2 text-sm text-error-strong">Acceptance could not be recorded. Retry.</p> : null}
              </>
            ) : (
              <p className="mt-1 text-sm text-muted">
                Sign in to record acceptance. Reading this policy never counts as acceptance.
              </p>
            )}
          </Card>
        ) : null}
        {slug === "cookies" ? <CookieChoices signedIn={signedIn} setToast={setToast} /> : null}
      </article>
      <aside className="space-y-4">
        {toc.length ? (
          <Card>
            <h3 className="font-display font-bold text-ink">On this page</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {toc.map((entry) => (
                <li key={entry.id}><a href={`#section-${entry.id}`} className="text-muted hover:text-ink">{entry.title}</a></li>
              ))}
            </ul>
          </Card>
        ) : null}
        <Card>
          <h3 className="font-display font-bold text-ink">Version history</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {item.history.map((v) => (
              <li key={v.versionNumber}>
                <button className="text-primary hover:underline"
                  onClick={() => setSelectedVersion(v.versionNumber === item.current?.versionNumber ? null : v.versionNumber)}>
                  Version {v.versionLabel}
                </button>
                <span className="block text-xs text-muted">
                  {statusLabel(v.state)} · Effective {fmtDate(v.effectiveAt)}
                  {v.changeSummary ? ` · ${v.changeSummary}` : ""}
                </span>
              </li>
            ))}
          </ul>
          {selectedVersion !== null ? (
            <Btn variant="soft" className="mt-3" onClick={() => setSelectedVersion(null)}>Back to current</Btn>
          ) : null}
        </Card>
      </aside>
    </div>
  );
}

function CookieChoices({ signedIn, setToast }: { signedIn: boolean; setToast: (t: string) => void }) {
  const queryClient = useQueryClient();
  const cookies = useQuery({ queryKey: ["cookies"], queryFn: helpApi.cookies, retry: false });
  const [prefs, setPrefs] = useState<{ functional: boolean; analytics: boolean; marketing: boolean } | null>(null);
  useEffect(() => {
    if (cookies.data && prefs === null) {
      const stored = !signedIn
        ? window.localStorage.getItem("aptiverse-cookie-choices")
        : null;
      if (stored) {
        try { setPrefs(JSON.parse(stored)); return; } catch { /* fall through */ }
      }
      const p = cookies.data.item.preferences;
      setPrefs({ functional: p.functional, analytics: p.analytics, marketing: p.marketing });
    }
  }, [cookies.data, prefs, signedIn]);
  const save = useMutation({
    mutationFn: async () => {
      if (!prefs) return;
      if (signedIn) await helpApi.saveCookies(prefs);
      else window.localStorage.setItem("aptiverse-cookie-choices", JSON.stringify(prefs));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cookies"] });
      setToast("Cookie choices saved. Optional categories stay off unless you enable them.");
    },
  });
  if (cookies.isLoading || cookies.error)
    return <QueryState isLoading={cookies.isLoading} error={cookies.error} retry={() => cookies.refetch()} />;
  const data = cookies.data!.item;
  return (
    <Card className="mt-6">
      <h3 className="font-display font-bold text-ink">Your cookie choices</h3>
      <p className="mt-1 text-sm text-muted">{data.note}</p>
      <div className="mt-4 space-y-3">
        {data.inventory.map((entry) => {
          const key = entry.category as "necessary" | "functional" | "analytics" | "marketing";
          const checked = key === "necessary" ? true : Boolean(prefs?.[key]);
          return (
            <label key={entry.category} className="flex items-start gap-3 rounded-xl border border-border p-3">
              <input type="checkbox" checked={checked} disabled={key === "necessary"}
                onChange={(e) => prefs && key !== "necessary" && setPrefs({ ...prefs, [key]: e.target.checked })}
                className="mt-1" />
              <span>
                <span className="block text-sm font-medium text-ink">
                  {entry.name} <Badge tone={entry.implemented ? "success" : "muted"}>
                    {entry.implemented ? "implemented" : "not implemented"}
                  </Badge>
                </span>
                <span className="block text-sm text-muted">{entry.purpose}</span>
              </span>
            </label>
          );
        })}
      </div>
      <Btn variant="primary" className="mt-4" disabled={!prefs || save.isPending} onClick={() => save.mutate()}>
        Save choices
      </Btn>
      {!signedIn ? <p className="mt-2 text-xs text-muted">Guest choices are stored on this device only.</p> : null}
    </Card>
  );
}

function PrivacyView({ navigate, signedIn, setToast }: {
  navigate: Navigate; signedIn: boolean; setToast: (t: string) => void;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Privacy &amp; Cookies</h2>
        <p className="mt-1 text-sm text-muted">
          Read the privacy policy when published, manage cookie choices, and use
          account data controls. Privacy choices are never bundled into policy acceptance.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Btn variant="soft" onClick={() => navigate({ kind: "policy", slug: "privacy" }, "privacy")}>Privacy Policy</Btn>
        <Btn variant="soft" onClick={() => navigate({ kind: "policy", slug: "cookies" }, "cookies")}>Cookie Policy</Btn>
        <Btn variant="soft" onClick={() => navigate({ kind: "article", slug: "privacy-controls" }, "privacy-controls")}>Privacy controls guide</Btn>
        {signedIn ? <Link href="/settings" className="rounded-[10px] border border-border bg-surface px-4 py-2 text-sm font-medium text-ink">Data export &amp; deletion in Settings</Link> : null}
      </div>
      <CookieChoices signedIn={signedIn} setToast={setToast} />
    </div>
  );
}

function StatusView() {
  const status = useQuery({ queryKey: ["help-status"], queryFn: helpApi.status, retry: false });
  const incidents = useQuery({ queryKey: ["status-incidents"], queryFn: helpApi.incidents, retry: false });
  if (status.isLoading || status.error)
    return <QueryState isLoading={status.isLoading} error={status.error} retry={() => status.refetch()} />;
  const data = status.data!.item;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Platform Status</h2>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
          <Badge tone={statusTone(data.overall)}>{statusLabel(data.overall)}</Badge>
          <span>Last checked {new Date(data.lastCheckedAt).toLocaleString()}</span>
        </p>
        <p className="mt-1 text-xs text-muted">{data.basis}</p>
      </div>
      <Card>
        <ul className="divide-y divide-border">
          {data.services.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span>
                <span className="block font-medium text-ink">{s.name}</span>
                <span className="block text-xs text-muted">{s.note}</span>
              </span>
              <Badge tone={statusTone(s.state)}>{statusLabel(s.state)}</Badge>
            </li>
          ))}
        </ul>
      </Card>
      <section aria-label="Incidents and maintenance">
        <h3 className="mb-3 font-display text-lg font-bold text-ink">Incidents &amp; maintenance</h3>
        {incidents.isLoading ? <p className="text-sm text-muted">Loading…</p>
          : (incidents.data?.items.length ?? 0) === 0
            ? <StateBox title="No published incidents" body="Published incident and maintenance updates will appear here." />
            : (
              <div className="space-y-3">
                {incidents.data!.items.map((incident) => (
                  <Card key={incident.id}>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone={incident.severity === "critical" ? "error" : incident.severity === "maintenance" ? "warning" : "primary"}>
                        {statusLabel(incident.severity)}
                      </Badge>
                      <Badge>{statusLabel(incident.status)}</Badge>
                      <span className="text-xs text-muted">{incident.publicId} · {fmtDate(incident.startedAt)}</span>
                    </div>
                    <h4 className="mt-2 font-display font-bold text-ink">{incident.title}</h4>
                    {incident.summary ? <p className="mt-1 text-sm text-muted">{incident.summary}</p> : null}
                    {incident.scheduledStart ? (
                      <p className="mt-1 text-xs text-muted">
                        Scheduled {new Date(incident.scheduledStart).toLocaleString()}
                        {incident.scheduledEnd ? ` – ${new Date(incident.scheduledEnd).toLocaleString()}` : ""}
                      </p>
                    ) : null}
                    <ul className="mt-3 space-y-2 text-sm">
                      {incident.updates.map((u) => (
                        <li key={u.id} className="border-l-2 border-border pl-3">
                          <span className="font-medium text-ink">{statusLabel(u.status)}</span>
                          <span className="text-muted"> · {new Date(u.at).toLocaleString()}</span>
                          <p className="text-muted">{u.body}</p>
                        </li>
                      ))}
                    </ul>
                  </Card>
                ))}
              </div>
            )}
      </section>
    </div>
  );
}

function AppealsView({ signedIn, setToast }: { signedIn: boolean; setToast: (t: string) => void }) {
  const queryClient = useQueryClient();
  const eligible = useQuery({
    queryKey: ["appeal-eligible"], queryFn: helpApi.appealEligible, retry: false, enabled: signedIn,
  });
  const mine = useQuery({
    queryKey: ["my-appeals"], queryFn: helpApi.myAppeals, retry: false, enabled: signedIn,
  });
  const reports = useQuery({
    queryKey: ["my-reports"], queryFn: helpApi.myReports, retry: false, enabled: signedIn,
  });
  const [explanations, setExplanations] = useState<Record<string, string>>({});
  const submit = useMutation({
    mutationFn: (enforcementId: string) =>
      helpApi.submitAppeal(enforcementId, explanations[enforcementId] ?? ""),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-appeals"] });
      queryClient.invalidateQueries({ queryKey: ["appeal-eligible"] });
      setToast("Appeal submitted for independent review.");
    },
  });
  if (!signedIn) {
    return <StateBox title="Sign in to view appeals"
      body="Appeal eligibility is tied to enforcement applied to your account. Suspended accounts can still sign in to appeal."
      action={<Link href="/" className="rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-medium text-white">Sign in</Link>} />;
  }
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Reports &amp; Appeals</h2>
        <p className="mt-1 text-sm text-muted">
          Enforcement decisions can be appealed once with new information or a policy
          argument. Appeals are reviewed independently and can uphold, modify or reverse
          the original decision. Reporter identities and confidential evidence are never shown.
        </p>
      </div>
      <Card>
        <h3 className="font-display font-bold text-ink">Eligible to appeal</h3>
        {eligible.isLoading ? <p className="mt-2 text-sm text-muted">Loading…</p>
          : (eligible.data?.items.length ?? 0) === 0
            ? <p className="mt-2 text-sm text-muted">No active enforcement on your account is eligible for appeal.</p>
            : (
              <div className="mt-3 space-y-4">
                {eligible.data!.items.map((item) => (
                  <div key={item.id} className="rounded-xl border border-border p-4">
                    <p className="font-medium text-ink">{statusLabel(item.kind)}</p>
                    <p className="mt-1 text-sm text-muted">{item.reason}</p>
                    <p className="mt-1 text-xs text-muted">
                      Since {fmtDate(item.startsAt)}{item.expiresAt ? ` · until ${fmtDate(item.expiresAt)}` : ""}
                    </p>
                    <textarea rows={3} className={`${inputCls} mt-3`}
                      placeholder="Grounds for appeal: new information or policy argument (min. 10 characters)"
                      value={explanations[item.id] ?? ""}
                      onChange={(e) => setExplanations({ ...explanations, [item.id]: e.target.value })} />
                    <Btn variant="primary" className="mt-2"
                      disabled={(explanations[item.id] ?? "").trim().length < 10 || submit.isPending}
                      onClick={() => submit.mutate(item.id)}>
                      Submit appeal
                    </Btn>
                  </div>
                ))}
              </div>
            )}
        {submit.isError ? <p className="mt-2 text-sm text-error-strong">
          {submit.error instanceof ApiError ? submit.error.message : "Appeal could not be submitted."}</p> : null}
      </Card>
      <Card>
        <h3 className="font-display font-bold text-ink">My appeals</h3>
        {(mine.data?.items.length ?? 0) === 0
          ? <p className="mt-2 text-sm text-muted">No appeals submitted yet.</p>
          : (
            <ul className="mt-2 space-y-2 text-sm">
              {mine.data!.items.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2">
                  <Badge tone={a.status === "reversed" ? "success" : a.status === "upheld" ? "error" : "primary"}>
                    {statusLabel(a.status)}
                  </Badge>
                  <span className="text-ink">{a.publicId}</span>
                  <span className="text-muted">{fmtDate(a.createdAt)}{a.outcomeReason ? ` · ${a.outcomeReason}` : ""}</span>
                </li>
              ))}
            </ul>
          )}
      </Card>
      <Card>
        <h3 className="font-display font-bold text-ink">My reports</h3>
        {(reports.data?.items.length ?? 0) === 0
          ? <p className="mt-2 text-sm text-muted">No reports submitted yet.</p>
          : (
            <ul className="mt-2 space-y-2 text-sm">
              {reports.data!.items.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2">
                  <Badge>{statusLabel(r.status)}</Badge>
                  <span className="text-ink">{r.publicId}</span>
                  <span className="text-muted">{statusLabel(r.category)} · {fmtDate(r.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
      </Card>
    </div>
  );
}
