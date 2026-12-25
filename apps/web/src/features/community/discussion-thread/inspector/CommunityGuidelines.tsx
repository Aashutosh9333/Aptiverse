"use client";
import Link from "next/link";
import { Card } from "../../shared/components/community-ui";
import { useCommunityStore } from "../../store/community-ui.store";
import { useThreadData } from "../../hooks/useCommunity";
export function CommunityGuidelines() {
  const set = useCommunityStore((s) => s.set);
  const { discussion } = useThreadData();
  return (
    <Card>
      <h3 className="mb-2 font-display text-base font-bold text-ink">Keep discussions constructive</h3>
      <p className="text-sm leading-relaxed text-muted">Share reproducible examples, cite documentation where possible, and respect differing architectural tradeoffs. Community answers are separate from formal engineering reviews and do not create evidence.</p>
      <div className="mt-3 flex gap-3">
        <Link href="/info/help" className="text-sm font-medium text-primary hover:underline">Community Guidelines</Link>
        {discussion ? (
          <button className="text-sm font-medium text-primary hover:underline"
            onClick={() => set({ dialog: "report", reportTarget: { kind: "thread", id: discussion.id, label: "This discussion" } })}>
            Report a Concern
          </button>
        ) : null}
      </div>
    </Card>
  );
}
