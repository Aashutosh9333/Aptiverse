"use client";
import { useState } from "react";
import { Btn, DrawerShell, FieldError, inputCls } from "../../shared/components/community-ui";
import { useCategories, useThreadActions, useThreadData } from "../../hooks/useCommunity";
import { slugifyTag } from "../../services/community.adapters";
import { useCommunityStore } from "../../store/community-ui.store";
import { editDiscussionSchema } from "../../validation/discussion.schema";
export function EditDiscussionDrawer() {
  const drawer = useCommunityStore((s) => s.drawer);
  const set = useCommunityStore((s) => s.set);
  const { discussion: d } = useThreadData();
  const { categories } = useCategories();
  const actions = useThreadActions();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [seededFor, setSeededFor] = useState("");
  const [pending, setPending] = useState(false);
  if (drawer !== "edit-discussion" || !d) return null;
  if (seededFor !== d.id) {
    setSeededFor(d.id); setTitle(d.title); setBody(d.rawBody);
    setTags(d.tags.join(", ")); setCategorySlug(d.categorySlug);
    setCode(d.codeSnippet?.code ?? "");
  }
  return (
    <DrawerShell title="Edit Discussion" onClose={() => set({ drawer: null })}>
      <p className="mb-4 text-sm text-muted">Edits are saved to the server and recorded in revision history.</p>
      <label className="block text-sm font-medium text-ink">Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} className={`${inputCls} mt-1`} /></label>
      <label className="mt-3 block text-sm font-medium text-ink">Body
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} className={`${inputCls} mt-1`} /></label>
      <label className="mt-3 block text-sm font-medium text-ink">Category
        <select value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)} className={`${inputCls} mt-1`}>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select></label>
      <label className="mt-3 block text-sm font-medium text-ink">Tags (comma separated)
        <input value={tags} onChange={(e) => setTags(e.target.value)} className={`${inputCls} mt-1`} /></label>
      <label className="mt-3 block text-sm font-medium text-ink">Code snippet (optional)
        <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={5} spellCheck={false}
          className={`${inputCls} mt-1 font-mono`} /></label>
      <FieldError message={error} />
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={() => set({ drawer: null })}>Cancel</Btn>
        <Btn variant="primary" disabled={pending} onClick={async () => {
          const parsed = editDiscussionSchema.safeParse({ title, body, tags });
          if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
          setPending(true);
          try {
            const res = await actions.updateThread({
              title: title.trim(), body: body.trim(), categorySlug,
              tagSlugs: tags.split(",").map((t) => slugifyTag(t)).filter(Boolean),
              codeSnippet: code.trim()
                ? { language: d.codeSnippet?.language ?? "text", code: code.trim() } : null,
            });
            if (res !== null) {
              set({ drawer: null });
              useCommunityStore.getState().notify("Discussion updated.");
            }
          } catch { /* surfaced by mutation handler */ } finally { setPending(false); }
        }}>{pending ? "Saving…" : "Save Changes"}</Btn>
      </div>
    </DrawerShell>
  );
}
