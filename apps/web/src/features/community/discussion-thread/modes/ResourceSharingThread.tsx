"use client";
import { ExternalLink } from "lucide-react";
import { AnswerSection } from "../answers/AnswerSection";
import { DiscussionAuthor } from "../components/DiscussionAuthor";
import { DiscussionContent } from "../components/DiscussionContent";
import { DiscussionEngagement } from "../components/DiscussionEngagement";
import { Card } from "../../shared/components/community-ui";
import { useThreadData } from "../../hooks/useCommunity";
export function ResourceSharingThread() {
  const { discussion } = useThreadData();
  const resources = discussion?.resources ?? [];
  return (<>
    <DiscussionAuthor /><DiscussionContent />
    <Card>
      <h2 className="mb-3 font-display text-base font-bold text-ink">Shared Resources</h2>
      {resources.length === 0
        ? <p className="text-sm text-muted">No links were shared in this post yet.</p>
        : (
          <ul className="space-y-2.5">
            {resources.map((r) => (
              <li key={r.href} className="flex items-center gap-3 rounded-xl border border-border p-3">
                <ExternalLink size={16} className="shrink-0 text-primary" aria-hidden />
                <div className="min-w-0 flex-1">
                  <a href={r.href} target="_blank" rel="noreferrer noopener"
                    className="break-all text-left text-sm font-semibold text-ink hover:text-primary">{r.title}</a>
                  <p className="text-xs text-muted">{r.kind} · {r.source}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
    </Card>
    <DiscussionEngagement /><AnswerSection />
  </>);
}
