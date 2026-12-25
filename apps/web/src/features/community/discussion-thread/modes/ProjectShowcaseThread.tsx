"use client";
import Link from "next/link";
import { FolderGit2 } from "lucide-react";
import { AnswerSection } from "../answers/AnswerSection";
import { DiscussionAuthor } from "../components/DiscussionAuthor";
import { DiscussionContent } from "../components/DiscussionContent";
import { DiscussionEngagement } from "../components/DiscussionEngagement";
import { Card } from "../../shared/components/community-ui";
import { TopicChip } from "../../shared/components/TopicChip";
import { useThreadData } from "../../hooks/useCommunity";
export function ProjectShowcaseThread() {
  const { discussion } = useThreadData();
  const showcase = discussion?.showcase;
  return (<>
    <DiscussionAuthor /><DiscussionContent />
    {showcase ? (
      <Card>
        <div className="flex flex-wrap items-start gap-3">
          <FolderGit2 className="text-primary" aria-hidden />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold text-ink">{showcase.project}</h2>
            <div className="mt-2 flex flex-wrap gap-1.5">{showcase.stack.map((t) => <TopicChip key={t} label={t} />)}</div>
          </div>
          {showcase.projectId ? (
            <Link href={`/projects/${showcase.projectId}`} className="text-sm font-medium text-primary hover:underline">
              View Project
            </Link>
          ) : null}
        </div>
        <p className="mt-3 text-sm text-muted">
          Showcase feedback is community discussion — it does not by itself create
          verified skill evidence, which comes only from structured review.
        </p>
      </Card>
    ) : null}
    <DiscussionEngagement /><AnswerSection />
  </>);
}
