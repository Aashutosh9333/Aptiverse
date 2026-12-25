"use client";
import { useThreadData } from "../../hooks/useCommunity";
export function ArticleHeader() {
  const { discussion: d } = useThreadData();
  if (!d) return null;
  const words = d.rawBody.split(/\s+/).filter(Boolean).length;
  return <p className="text-sm text-muted">Long-form technical article · {Math.max(1, Math.round(words / 200))} min read · by {d.author.name}</p>;
}
