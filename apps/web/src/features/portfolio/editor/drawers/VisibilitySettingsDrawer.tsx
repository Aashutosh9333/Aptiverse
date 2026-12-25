"use client";
import { VISIBILITY_OPTIONS } from "../data/portfolio.constants";
import { PortfolioDrawerShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";
import { visibilityLabel, visibilityValue } from "../types/portfolio.types";

// P18-P Visibility Settings drawer. Unlisted != private: anyone with the
// link can view an unlisted portfolio; it is only excluded from discovery.
export function VisibilitySettingsDrawer() {
  const draft = usePortfolioDraft();
  if (!draft.data) return null;
  const portfolio = draft.data.portfolio;
  const current = visibilityLabel(portfolio.visibility);
  return (
    <PortfolioDrawerShell title="Visibility Settings" onClose={() => draft.setDrawer(null)}>
      <div className="mt-4 space-y-3 text-sm">
        {VISIBILITY_OPTIONS.map((v) => (
          <label key={v} className="flex items-center gap-2 rounded-xl border border-border px-4 py-3 font-medium">
            <input
              type="radio"
              name="visibility"
              checked={current === v}
              onChange={() =>
                void draft.run(
                  () => portfolioApi.patchPortfolio({
                    visibility: visibilityValue(v),
                    version: portfolio.version,
                  }),
                  `Visibility set to ${v}. Publish to apply it publicly.`,
                )
              }
              className="accent-[#4A58E8]"
            />{" "}
            {v}
            <span className="block text-xs font-normal text-muted">
              {v === "Public"
                ? "Anyone can view; listed in search and sitemap."
                : v === "Shared link only"
                  ? "Anyone with the link can view (unlisted, not private); excluded from search/sitemap and noindex."
                  : "Only you can view it."}
            </span>
          </label>
        ))}
        <p className="text-muted">Section-level visibility is controlled with the eye toggles. Privacy is enforced by the backend on every public read.</p>
        <button
          onClick={() => draft.setDrawer(null)}
          className="w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white"
        >
          Done
        </button>
      </div>
    </PortfolioDrawerShell>
  );
}
