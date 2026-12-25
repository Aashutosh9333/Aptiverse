"use client";
import { RichContentRenderer } from "../../shared/components/RichContentRenderer";
import { extractArticleHeadings } from "../../utils/extractArticleHeadings";
import { useThreadData } from "../../hooks/useCommunity";
export function ArticleContent() {
  const { discussion } = useThreadData();
  const sections = discussion?.articleSections ?? [];
  const headings = extractArticleHeadings(sections);
  if (!sections.length) return null;
  return (
    <div className="space-y-6">
      {sections.map((s, i) => (
        <section key={headings[i].id} id={headings[i].id} className="scroll-mt-24">
          <h2 className="mb-2 font-display text-xl font-bold text-ink">{s.heading}</h2>
          <RichContentRenderer paragraphs={s.body} />
        </section>
      ))}
    </div>
  );
}
