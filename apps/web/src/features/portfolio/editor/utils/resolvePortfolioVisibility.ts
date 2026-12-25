import type { PortfolioVisibility } from "../types/portfolio.types";

export interface ResolvedPortfolioVisibility {
  publishLabel: string;
  visibilityLabel: PortfolioVisibility;
  isPublic: boolean;
  description: string;
}

export function resolvePortfolioVisibility(input: {
  visibility: PortfolioVisibility;
  published: boolean;
  draftDirty?: boolean;
}): ResolvedPortfolioVisibility {
  const { visibility, published, draftDirty } = input;
  return {
    publishLabel: !published
      ? "Draft"
      : draftDirty
        ? "Published · draft changes"
        : "Published",
    visibilityLabel: visibility,
    isPublic: published && visibility === "Public",
    description: !published
      ? "Draft only — not visible publicly until published."
      : visibility === "Public"
        ? "Published and visible to everyone; listed in search and sitemap."
        : visibility === "Shared link only"
          ? "Published; anyone with the link can view it. Not listed in search or sitemap (unlisted is not private)."
          : "Published but private — only you can view it.",
  };
}
