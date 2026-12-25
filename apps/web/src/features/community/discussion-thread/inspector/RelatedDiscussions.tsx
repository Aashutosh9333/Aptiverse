"use client";
import Link from "next/link";
import { Card } from "../../shared/components/community-ui";
import { useThreadData } from "../../hooks/useCommunity";
export function RelatedDiscussions() {
  const { related } = useThreadData();
  return (
    <Card>
      <h3 className="mb-3 font-display text-base font-bold text-ink">Related Discussions</h3>
      {related.length === 0
        ? <p className="text-sm text-muted">No related discussions yet.</p>
        : (
          <ul className="space-y-3">
            {related.map((r) => (
              <li key={r.id}>
                <Link href={`/community/${r.slug}`} className="text-sm font-medium text-ink hover:text-primary">{r.title}</Link>
                <p className="text-xs text-muted">{r.upvotes} score · {r.replies} replies · {r.categoryName}</p>
              </li>
            ))}
          </ul>
        )}
    </Card>
  );
}
