import type { PortfolioContribution } from "../../shared/types/portfolio.types";
import { PortfolioSectionRenderer } from "../../shared/components/PortfolioSectionRenderer";
import { PublicContributionCard } from "../components/PublicContributionCard";

export function ContributionsSection({ contributions }: { contributions: PortfolioContribution[] }) {
  return (
    <PortfolioSectionRenderer sectionKey="contributions" title="Open-Source Contributions">
      <div className="space-y-3">
        {contributions.map((c) => <PublicContributionCard key={c.title} contribution={c} />)}
      </div>
    </PortfolioSectionRenderer>
  );
}
