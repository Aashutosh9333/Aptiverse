"use client";
import { ACCENT_OPTIONS } from "../data/portfolio.constants";
import { PortfolioDrawerShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

// P18-O Appearance Settings drawer
export function AppearanceSettingsDrawer() {
  const draft = usePortfolioDraft();
  if (!draft.data) return null;
  const portfolio = draft.data.portfolio;
  return (
    <PortfolioDrawerShell title="Appearance Settings" onClose={() => draft.setDrawer(null)}>
      <div className="mt-4 space-y-3 text-sm">
        <label className="block font-medium">
          Template
          <select
            value={portfolio.template}
            onChange={(e) =>
              void draft.run(
                () => portfolioApi.patchPortfolio({ template: e.target.value, version: portfolio.version }),
                "Template saved to draft.",
              )
            }
            className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5"
          >
            {["Professional", "Minimal", "Technical"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="block font-medium">
          Accent
          <select
            value={portfolio.accent}
            onChange={(e) =>
              void draft.run(
                () => portfolioApi.patchPortfolio({ accent: e.target.value, version: portfolio.version }),
                "Accent saved to draft.",
              )
            }
            className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5"
          >
            {ACCENT_OPTIONS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <p className="text-muted">Limited customization keeps portfolios professional and consistent with P19. Changes apply on next publish.</p>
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
