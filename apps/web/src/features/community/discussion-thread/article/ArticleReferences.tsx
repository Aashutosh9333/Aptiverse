"use client";
import { useThreadData } from "../../hooks/useCommunity";
/** Links cited in the article body, extracted from the real content. */
export function ArticleReferences() {
  const { discussion } = useThreadData();
  const urls = Array.from(new Set(
    Array.from((discussion?.rawBody ?? "").matchAll(/https?:\/\/[^\s)]+/g)).map((m) => m[0]),
  ));
  if (!urls.length) return null;
  return (
    <section aria-label="References" className="rounded-2xl border border-border bg-surface p-4">
      <h3 className="mb-2 font-display text-sm font-bold text-ink">References</h3>
      <ul className="space-y-1.5">
        {urls.map((url) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noreferrer noopener"
              className="break-all text-sm text-primary hover:underline">{url}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
