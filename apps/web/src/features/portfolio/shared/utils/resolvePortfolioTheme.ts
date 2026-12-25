import type { PortfolioAccent, PortfolioTemplateName } from "../types/portfolio.types";

export interface PortfolioTheme {
  accentText: string; accentBg: string; accentSoft: string; container: string;
}
const ACCENTS: Record<PortfolioAccent, Omit<PortfolioTheme, "container">> = {
  Indigo: { accentText: "text-primary-strong", accentBg: "bg-primary-filled", accentSoft: "bg-pill" },
  Purple: { accentText: "text-accent-purple", accentBg: "bg-accent-purple", accentSoft: "bg-pill" },
  Cyan: { accentText: "text-accent-cyan", accentBg: "bg-accent-cyan", accentSoft: "bg-surface-subtle" },
};
export function resolvePortfolioTheme(
  accent: PortfolioAccent = "Indigo",
  template: PortfolioTemplateName = "Professional",
): PortfolioTheme {
  return {
    ...ACCENTS[accent],
    container: template === "Minimal" ? "max-w-3xl" : template === "Technical" ? "max-w-5xl font-mono" : "max-w-6xl",
  };
}
