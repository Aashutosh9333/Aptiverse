"use client";
// P30 Knowledge Base admin (B11): categories, articles with draft /
// publish / versions / compare / restore, FAQs, feedback. Publishing
// needs the explicit admin.help.publish permission (server-enforced).
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { Blocks } from "@/features/help/blocks";
import {
  Badge, Btn, Card, Cell, DataTable, DrawerShell, EmptyState, Field, Input, Row, Select, Textarea, statusTone,
} from "../components/ops-ui";
import { DeniedOrError, label } from "./SupportManagement";
import { blocksToText, helpAdminApi, textToBlocks, type AdminArticle } from "./help-admin.api";

export function KnowledgeAdmin() {
  const [section, setSection] = useState<"articles" | "categories" | "faqs" | "feedback">("articles");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["articles", "categories", "faqs", "feedback"] as const).map((s) => (
          <Btn key={s} variant={section === s ? "soft" : "ghost"} onClick={() => setSection(s)}>
            {label(s)}
          </Btn>
        ))}
      </div>
      {section === "articles" ? <Articles /> : null}
      {section === "categories" ? <Categories /> : null}
      {section === "faqs" ? <Faqs /> : null}
      {section === "feedback" ? <Feedback /> : null}
    </div>
  );
}

function useInvalidate() {
  const qc = useQueryClient();
  return (...keys: string[]) => keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
}

function Articles() {
  const invalidate = useInvalidate();
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const articles = useQuery({
    queryKey: ["admin-help-articles", status], queryFn: () => helpAdminApi.articles(status || undefined), retry: false,
  });
  const [error, setError] = useState("");
  const act = useMutation({
    mutationFn: async (run: () => Promise<unknown>) => run(),
    onSuccess: () => { setError(""); invalidate("admin-help-articles"); },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Action failed."),
  });
  return (
    <Card title="Articles" desc="Drafts are never public. Publishing needs the explicit publish permission."
      action={<Btn variant="primary" onClick={() => setEditing("new")}>New article</Btn>}>
      <Select aria-label="Article status" value={status} className="mb-4 w-auto"
        onChange={(e) => setStatus(e.target.value)}>
        <option value="">All statuses</option>
        <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option>
        <option value="ARCHIVED">Archived</option>
      </Select>
      {error ? <p className="mb-3 text-sm text-error-strong" role="alert">{error}</p> : null}
      {articles.isLoading ? <p className="text-sm text-muted">Loading…</p>
        : articles.error ? <DeniedOrError error={articles.error} retry={() => articles.refetch()} />
        : articles.data!.items.length === 0 ? <EmptyState title="No articles" desc="Create the first guide." />
        : (
          <DataTable head={["Article", "Category", "Status", "Version", "Updated", "Actions"]}>
            {articles.data!.items.map((a: AdminArticle) => (
              <Row key={a.id}>
                <Cell>
                  <span className="font-semibold">{a.title}</span>
                  <br /><span className="text-xs text-muted">/info/{a.slug}{a.hasDraft ? " · draft pending" : ""}</span>
                </Cell>
                <Cell>{a.category.title}</Cell>
                <Cell><Badge tone={statusTone(a.status)}>{label(a.status)}</Badge></Cell>
                <Cell>{a.version ? `v${a.version}` : "—"}</Cell>
                <Cell className="text-muted">{new Date(a.updatedAt).toLocaleDateString()}</Cell>
                <Cell>
                  <div className="flex flex-wrap gap-1">
                    <Btn onClick={() => setEditing(a.id)}>Edit</Btn>
                    {a.status === "PUBLISHED"
                      ? <Btn onClick={() => act.mutate(() => helpAdminApi.archive(a.id))}>Archive</Btn>
                      : a.status === "ARCHIVED"
                        ? <Btn onClick={() => act.mutate(() => helpAdminApi.restore(a.id))}>Restore</Btn>
                        : <Btn onClick={() => act.mutate(() => helpAdminApi.deleteArticle(a.id))}>Delete</Btn>}
                  </div>
                </Cell>
              </Row>
            ))}
          </DataTable>
        )}
      {editing ? <ArticleEditor id={editing === "new" ? null : editing} onClose={() => setEditing(null)} /> : null}
    </Card>
  );
}

function ArticleEditor({ id, onClose }: { id: string | null; onClose: () => void }) {
  const invalidate = useInvalidate();
  const categories = useQuery({ queryKey: ["admin-help-categories"], queryFn: helpAdminApi.categories, retry: false });
  const detail = useQuery({
    queryKey: ["admin-help-article", id], queryFn: () => helpAdminApi.article(id!), retry: false, enabled: Boolean(id),
  });
  const [form, setForm] = useState({ title: "", summary: "", categoryId: "", tags: "", body: "", changeNote: "" });
  const [preview, setPreview] = useState(false);
  const [compare, setCompare] = useState<{ from: number; to: number } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const item = detail.data?.item;
    if (item) {
      setForm({
        title: item.draft?.title ?? item.title,
        summary: item.draft?.summary ?? item.summary,
        categoryId: item.categoryId,
        tags: item.tags.map((t) => t.slug).join(", "),
        body: blocksToText(item.draft?.body ?? item.body),
        changeNote: "",
      });
    }
  }, [detail.data]);
  const comparison = useQuery({
    queryKey: ["admin-help-compare", id, compare?.from, compare?.to],
    queryFn: () => helpAdminApi.compare(id!, compare!.from, compare!.to),
    retry: false, enabled: Boolean(id && compare),
  });
  const act = useMutation({
    mutationFn: async (run: () => Promise<unknown>) => run(),
    onSuccess: () => {
      setError(""); invalidate("admin-help-articles", "admin-help-article");
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Action failed."),
  });
  const payload = () => ({
    title: form.title, summary: form.summary, categoryId: form.categoryId,
    tagSlugs: form.tags.split(",").map((t) => t.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).filter(Boolean),
    body: textToBlocks(form.body), changeSummary: form.changeNote,
  });
  const item = detail.data?.item;
  return (
    <DrawerShell title={id ? `Edit article` : "New article"} onClose={onClose}>
      {id && detail.isLoading ? <p className="text-sm text-muted">Loading…</p>
        : id && detail.error ? <DeniedOrError error={detail.error} retry={() => detail.refetch()} />
        : (
          <div className="space-y-4">
            {item ? (
              <div className="flex flex-wrap gap-2">
                <Badge tone={statusTone(item.status)}>{label(item.status)}</Badge>
                <span className="text-xs text-muted">/info/{item.slug}</span>
                {item.hasDraft ? <Badge tone="warning">Unpublished draft</Badge> : null}
              </div>
            ) : null}
            <Field label="Title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Summary"><Textarea rows={2} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
            <Field label="Category">
              <Select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">Select category…</option>
                {(categories.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </Select>
            </Field>
            <Field label="Tags (comma separated)">
              <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
            </Field>
            <Field label="Body (## heading, - list, > callout, ``` code, ![alt](url) image)">
              <Textarea rows={14} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            </Field>
            <Field label="Change note"><Input value={form.changeNote} onChange={(e) => setForm({ ...form, changeNote: e.target.value })} /></Field>
            {error ? <p className="text-sm text-error-strong" role="alert">{error}</p> : null}
            {notice ? <p className="text-sm text-success-strong" role="status">{notice}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Btn variant="primary" disabled={act.isPending || !form.title || !form.categoryId}
                onClick={() => act.mutate(async () => {
                  if (id) { await helpAdminApi.saveDraft(id, payload()); setNotice("Draft saved. The published version is unchanged."); }
                  else { await helpAdminApi.createArticle(payload()); onClose(); }
                })}>
                {id ? "Save draft" : "Create draft"}
              </Btn>
              {id ? (
                <Btn disabled={act.isPending}
                  onClick={() => act.mutate(async () => {
                    await helpAdminApi.saveDraft(id, payload());
                    await helpAdminApi.publish(id);
                    setNotice("Published.");
                  })}>
                  Save &amp; publish
                </Btn>
              ) : null}
              <Btn onClick={() => setPreview(!preview)}>{preview ? "Hide preview" : "Preview"}</Btn>
            </div>
            <p className="text-xs text-muted">
              Publishing requires the explicit admin.help.publish permission; without it the server returns 403.
            </p>
            {preview ? (
              <div className="rounded-xl border border-border p-4">
                <h3 className="mb-3 font-display text-xl font-bold text-ink">{form.title}</h3>
                <Blocks blocks={textToBlocks(form.body)} />
              </div>
            ) : null}
            {item?.versions.length ? (
              <section aria-label="Version history">
                <h3 className="font-display font-bold text-ink">Version history</h3>
                <ul className="mt-2 space-y-2 text-sm">
                  {item.versions.map((v) => (
                    <li key={v.versionNumber} className="flex flex-wrap items-center gap-2">
                      <Badge tone={statusTone(v.status)}>v{v.versionNumber} · {label(v.status)}</Badge>
                      <span className="text-muted">
                        {v.changeSummary || "—"} · {new Date(v.createdAt).toLocaleDateString()}
                      </span>
                      {v.status !== "DRAFT" ? (
                        <>
                          <Btn onClick={() => act.mutate(async () => {
                            await helpAdminApi.restoreVersion(id!, v.versionNumber);
                            setNotice(`v${v.versionNumber} copied into a new draft.`);
                          })}>Restore as draft</Btn>
                          {item.version && v.versionNumber !== item.version ? (
                            <Btn onClick={() => setCompare({ from: v.versionNumber, to: item.version })}>
                              Compare with published
                            </Btn>
                          ) : null}
                        </>
                      ) : null}
                    </li>
                  ))}
                </ul>
                {comparison.data ? (
                  <div className="mt-3 space-y-2 rounded-xl bg-surface-subtle p-3 text-sm">
                    <p className="font-medium text-ink">
                      Changes v{compare!.from} → v{compare!.to}
                    </p>
                    <p className="text-muted">
                      {comparison.data.item.titleChanged ? "Title changed. " : ""}
                      {comparison.data.item.summaryChanged ? "Summary changed. " : ""}
                      Blocks added: {comparison.data.item.blocks.added.length} ·
                      changed: {comparison.data.item.blocks.changed.length} ·
                      removed: {comparison.data.item.blocks.removed.length} ·
                      unchanged: {comparison.data.item.blocks.unchanged}
                    </p>
                  </div>
                ) : null}
              </section>
            ) : null}
          </div>
        )}
    </DrawerShell>
  );
}

function Categories() {
  const invalidate = useInvalidate();
  const categories = useQuery({ queryKey: ["admin-help-categories"], queryFn: helpAdminApi.categories, retry: false });
  const [form, setForm] = useState({ title: "", description: "", icon: "book", parentId: "" });
  const [error, setError] = useState("");
  const act = useMutation({
    mutationFn: async (run: () => Promise<unknown>) => run(),
    onSuccess: () => { setError(""); invalidate("admin-help-categories"); },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Action failed."),
  });
  return (
    <Card title="Categories" desc="Unique slugs, cycle-safe parents, no orphan deletion.">
      {error ? <p className="mb-3 text-sm text-error-strong" role="alert">{error}</p> : null}
      {categories.isLoading ? <p className="text-sm text-muted">Loading…</p>
        : categories.error ? <DeniedOrError error={categories.error} retry={() => categories.refetch()} />
        : (
          <DataTable head={["Category", "Status", "Articles", "FAQs", "Actions"]}>
            {categories.data!.items.map((c) => (
              <Row key={c.id}>
                <Cell><span className="font-semibold">{c.title}</span><br />
                  <span className="text-xs text-muted">/info/{c.slug}{c.parentId ? " · child category" : ""}</span></Cell>
                <Cell><Badge tone={statusTone(c.status)}>{label(c.status)}</Badge></Cell>
                <Cell>{c.articleCount}</Cell><Cell>—</Cell>
                <Cell>
                  <div className="flex gap-1">
                    <Btn onClick={() => act.mutate(() => helpAdminApi.updateCategory(c.id, {
                      status: c.status === "active" ? "archived" : "active", expectedVersion: c.version,
                    }))}>
                      {c.status === "active" ? "Archive" : "Restore"}
                    </Btn>
                    <Btn onClick={() => act.mutate(() => helpAdminApi.deleteCategory(c.id))}>Delete</Btn>
                  </div>
                </Cell>
              </Row>
            ))}
          </DataTable>
        )}
      <form className="mt-5 grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
        e.preventDefault();
        act.mutate(async () => {
          await helpAdminApi.createCategory({
            title: form.title, description: form.description, icon: form.icon,
            ...(form.parentId ? { parentId: form.parentId } : {}),
          });
          setForm({ title: "", description: "", icon: "book", parentId: "" });
        });
      }}>
        <Field label="New category title"><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label="Description"><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <Field label="Icon name"><Input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} /></Field>
        <Field label="Parent (optional)">
          <Select value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}>
            <option value="">Top level</option>
            {(categories.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </Select>
        </Field>
        <Btn variant="primary" type="submit" disabled={act.isPending}>Create category</Btn>
      </form>
    </Card>
  );
}

function Faqs() {
  const invalidate = useInvalidate();
  const faqs = useQuery({ queryKey: ["admin-help-faqs"], queryFn: helpAdminApi.faqs, retry: false });
  const categories = useQuery({ queryKey: ["admin-help-categories"], queryFn: helpAdminApi.categories, retry: false });
  const [form, setForm] = useState({ question: "", answer: "", categoryId: "", sortOrder: 0 });
  const [error, setError] = useState("");
  const act = useMutation({
    mutationFn: async (run: () => Promise<unknown>) => run(),
    onSuccess: () => { setError(""); invalidate("admin-help-faqs"); },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Action failed."),
  });
  return (
    <Card title="FAQs" desc="Published FAQs appear in P32 and help search.">
      {error ? <p className="mb-3 text-sm text-error-strong" role="alert">{error}</p> : null}
      {faqs.isLoading ? <p className="text-sm text-muted">Loading…</p>
        : faqs.error ? <DeniedOrError error={faqs.error} retry={() => faqs.refetch()} />
        : (
          <DataTable head={["Question", "Status", "Order", "Actions"]}>
            {faqs.data!.items.map((f) => (
              <Row key={f.id}>
                <Cell><span className="font-semibold">{f.question}</span><br />
                  <span className="text-xs text-muted">{f.answer.slice(0, 90)}…</span></Cell>
                <Cell><Badge tone={statusTone(f.status)}>{label(f.status)}</Badge></Cell>
                <Cell>{f.sortOrder}</Cell>
                <Cell>
                  <div className="flex gap-1">
                    <Btn onClick={() => act.mutate(() => helpAdminApi.updateFaq(f.id, {
                      status: f.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
                    }))}>
                      {f.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                    </Btn>
                    <Btn onClick={() => act.mutate(() => helpAdminApi.deleteFaq(f.id))}>Delete</Btn>
                  </div>
                </Cell>
              </Row>
            ))}
          </DataTable>
        )}
      <form className="mt-5 grid gap-3" onSubmit={(e) => {
        e.preventDefault();
        act.mutate(async () => {
          await helpAdminApi.createFaq({
            question: form.question, answer: form.answer, sortOrder: form.sortOrder,
            status: "DRAFT", ...(form.categoryId ? { categoryId: form.categoryId } : {}),
          });
          setForm({ question: "", answer: "", categoryId: "", sortOrder: 0 });
        });
      }}>
        <Field label="Question"><Input required value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} /></Field>
        <Field label="Answer"><Textarea required rows={3} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Category">
            <Select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              <option value="">General</option>
              {(categories.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
          </Field>
          <Field label="Sort order">
            <Input type="number" value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} />
          </Field>
        </div>
        <Btn variant="primary" type="submit" disabled={act.isPending}>Create draft FAQ</Btn>
      </form>
    </Card>
  );
}

function Feedback() {
  const feedback = useQuery({ queryKey: ["admin-help-feedback"], queryFn: helpAdminApi.feedback, retry: false });
  return (
    <Card title="Article feedback" desc="Individual feedback is staff-only and never shown publicly.">
      {feedback.isLoading ? <p className="text-sm text-muted">Loading…</p>
        : feedback.error ? <DeniedOrError error={feedback.error} retry={() => feedback.refetch()} />
        : feedback.data!.items.length === 0 ? <EmptyState title="No feedback yet" desc="Reader ratings will appear here." />
        : (
          <DataTable head={["Article", "Rating", "Comment", "Source", "When"]}>
            {feedback.data!.items.map((f) => (
              <Row key={f.id}>
                <Cell>{f.article.title}<br /><span className="text-xs text-muted">v{f.versionNumber}</span></Cell>
                <Cell><Badge tone={f.helpful ? "success" : "error"}>{f.helpful ? "Helpful" : "Not helpful"}</Badge></Cell>
                <Cell>{f.comment || "—"}</Cell>
                <Cell>{label(f.source)}</Cell>
                <Cell className="text-muted">{new Date(f.createdAt).toLocaleDateString()}</Cell>
              </Row>
            ))}
          </DataTable>
        )}
    </Card>
  );
}
