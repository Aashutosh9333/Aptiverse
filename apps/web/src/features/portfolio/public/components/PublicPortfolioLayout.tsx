import type { ReactNode } from "react";
import { PublicPortfolioHeader } from "./PublicPortfolioHeader";
import { PublicPortfolioFooter } from "./PublicPortfolioFooter";

/** Standalone public website layout — no application sidebar. */
export function PublicPortfolioLayout({ handle, name, headline, onShare, onContact, onReport, children }: {
  handle: string; name: string; headline: string;
  onShare: () => void; onContact: () => void; onReport: () => void; children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <PublicPortfolioHeader handle={handle} onShare={onShare} onContact={onContact} />
      <main id="main-content" className="mx-auto max-w-6xl space-y-5 px-4 py-8"><span id="overview" />{children}</main>
      <PublicPortfolioFooter name={name} headline={headline} onContact={onContact} onReport={onReport} />
    </div>
  );
}
