"use client";
import { BuildProofCard } from "./BuildProofCard";
import { ContributionReadiness } from "./ContributionReadiness";
import { RecentActivity } from "./RecentActivity";
import { RecommendedProjects } from "./RecommendedProjects";

export function BoardSidebar({ onViewContributions }: { onViewContributions: () => void }) {
  return (
    <aside className="space-y-4 xl:sticky xl:top-24">
      <ContributionReadiness />
      <RecommendedProjects />
      <RecentActivity onViewContributions={onViewContributions} />
      <BuildProofCard />
      <p className="px-1 text-xs leading-relaxed text-muted">
        Demo catalogue: tasks are fictional. Live GitHub integration, claiming and verification connect with the task API — merge is never promised.
      </p>
    </aside>
  );
}
