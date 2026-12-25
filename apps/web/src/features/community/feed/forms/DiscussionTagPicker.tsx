"use client";
import { useState } from "react";
import { useCategories, useTags } from "../../hooks/useCommunity";
import { slugifyTag } from "../../services/community.adapters";
import { inputCls } from "../components/feed-ui";

export function DiscussionTagPicker({ tags, categorySlug, onTags, onCategory, tagError, categoryError }: {
  tags: string[]; categorySlug: string;
  onTags: (t: string[]) => void; onCategory: (slug: string) => void;
  tagError?: string; categoryError?: string;
}) {
  const { categories } = useCategories();
  const { tags: knownTags } = useTags();
  const [input, setInput] = useState("");
  const add = (raw: string) => {
    const t = raw.trim();
    if (t && !tags.some((x) => slugifyTag(x) === slugifyTag(t)) && tags.length < 5) onTags([...tags, t]);
    setInput("");
  };
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-ink">Category</span>
        <select value={categorySlug} onChange={(e) => onCategory(e.target.value)} className={inputCls} aria-label="Category">
          <option value="">Choose a category…</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        {categoryError ? <p className="mt-1 text-xs text-error-strong">{categoryError}</p> : null}
      </label>
      <div>
        <span className="mb-1 block text-sm font-medium text-ink">Tags (1–5)</span>
        {knownTags.length ? (
          <div className="mb-2 flex flex-wrap gap-2">
            {knownTags.slice(0, 12).map((t) => {
              const selected = tags.some((x) => slugifyTag(x) === t.slug);
              return (
                <button key={t.slug} aria-pressed={selected}
                  onClick={() => selected ? onTags(tags.filter((x) => slugifyTag(x) !== t.slug)) : add(t.name)}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium ${selected ? "bg-primary-filled text-white" : "bg-surface-subtle text-muted"}`}>
                  #{t.slug}
                </button>
              );
            })}
          </div>
        ) : null}
        <div className="flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(input); } }}
            placeholder="e.g. Express.js — press Enter" className={inputCls} aria-label="Add tag" />
          <button onClick={() => add(input)} className="shrink-0 rounded-[10px] border border-border px-3 text-sm font-medium text-ink hover:bg-surface-subtle">Add</button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {tags.map((t) => (
            <button key={t} onClick={() => onTags(tags.filter((x) => x !== t))} className="rounded-full bg-pill px-3 py-1 text-xs font-medium text-primary-strong">{t} ✕</button>
          ))}
        </div>
        {tagError ? <p className="mt-1 text-xs text-error-strong">{tagError}</p> : null}
      </div>
    </div>
  );
}
