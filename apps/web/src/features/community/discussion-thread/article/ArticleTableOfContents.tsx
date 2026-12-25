"use client";
import { extractArticleHeadings } from "../../utils/extractArticleHeadings";
import { useThreadData } from "../../hooks/useCommunity";
export function ArticleTableOfContents() {
  const { discussion } = useThreadData();
  const sections = discussion?.articleSections ?? [];
  const headings = extractArticleHeadings(sections);
  if (!headings.length) return null;
  return (
    <nav aria-label="Table of contents" className="rounded-2xl border border-border bg-surface p-4">
      <h3 className="mb-2 font-display text-sm font-bold text-ink">Table of Contents</h3>
      <ol className="space-y-1.5">
        {headings.map((h, i) => (
          <li key={h.id}><a href={`#${h.id}`} className="text-sm text-muted hover:text-primary">{i + 1}. {h.text}</a></li>
        ))}
      </ol>
    </nav>
  );
}
