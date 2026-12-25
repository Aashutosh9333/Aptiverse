import type { PortfolioProfile } from "../../shared/types/portfolio.types";

// Metadata shaping shared by the SSR page (Next generateMetadata).
export function generatePortfolioMetadata(profile: PortfolioProfile) {
  return {
    title: `${profile.name} — ${profile.headline} | Aptiverse`,
    description: profile.summary || profile.headline,
    openGraph: {
      title: `${profile.name} | Aptiverse`,
      description: profile.headline,
      type: "profile" as const,
    },
  };
}
