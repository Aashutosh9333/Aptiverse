"use client";
import { useCategories, useTags } from "../../hooks/useCommunity";
import { useFeedFilters } from "../hooks/useFeedFilters";
import type { DiscussionType } from "../types/discussion.types";
import { Btn, inputCls } from "./feed-ui";
export function DiscussionFilters() {
  const s = useFeedFilters();
  const { categories } = useCategories();
  const { tags } = useTags();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Discussion type" value={s.typeFilter} onChange={(e) => s.set({ typeFilter: e.target.value as "all" | DiscussionType })} className={`${inputCls} w-auto`}>
        <option value="all">All Types</option><option value="question">Questions</option>
        <option value="discussion">Discussions</option><option value="article">Articles</option>
        <option value="showcase">Project Showcases</option>
        <option value="code-feedback">Code Feedback</option><option value="resource">Resources</option>
      </select>
      <select aria-label="Category" value={s.topicFilter} onChange={(e) => s.set({ topicFilter: e.target.value })} className={`${inputCls} w-auto`}>
        <option value="all">All Categories</option>
        {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
      </select>
      <select aria-label="Tag" value={s.tagFilter} onChange={(e) => s.set({ tagFilter: e.target.value })} className={`${inputCls} w-auto`}>
        <option value="">All Tags</option>
        {tags.map((t) => <option key={t.slug} value={t.slug}>#{t.slug}</option>)}
      </select>
      <Btn onClick={() => s.set({ drawer: "filters" })}>⚙ Filter{s.activeCount > 0 ? ` (${s.activeCount})` : ""}</Btn>
      {s.activeCount > 0 || s.query ? <Btn variant="ghost" onClick={s.clearFilters}>Clear all</Btn> : null}
    </div>
  );
}
