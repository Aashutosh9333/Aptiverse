"use client";
import Link from "next/link";
import type { Discussion } from "../types/discussion.types";
import { Card } from "../components/feed-ui";
import { DiscussionActions } from "./DiscussionActions";
import { DiscussionCardHeader } from "./DiscussionCardHeader";
import { DiscussionCodePreview } from "./DiscussionCodePreview";
import { DiscussionContextLink } from "./DiscussionContextLink";
import { DiscussionExcerpt } from "./DiscussionExcerpt";
import { DiscussionTags } from "./DiscussionTags";
export function DiscussionCard({ d }: { d: Discussion }) {
  return (
    <Card>
      <DiscussionCardHeader d={d} />
      <h2 className="mt-3 font-display text-lg font-bold leading-snug text-ink">
        <Link href={`/community/${d.slug}`} className="hover:text-primary">{d.title}</Link>
      </h2>
      <DiscussionExcerpt text={d.excerpt} />
      {d.code ? <DiscussionCodePreview code={d.code} language={d.codeLanguage} /> : null}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <DiscussionTags tags={d.tags} tagSlugs={d.tagSlugs} />
        <DiscussionContextLink d={d} />
      </div>
      <DiscussionActions d={d} />
    </Card>
  );
}
