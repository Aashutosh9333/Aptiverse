"use client";
import { PORTFOLIO_SECTIONS, SECTION_KEYS } from "../data/portfolio.constants";
import { portfolioApi } from "../services/portfolio.api";
import { usePortfolioEditorStore } from "../store/portfolioEditor.store";
import type { PortfolioSectionName } from "../types/portfolio.types";
import { usePortfolioDraft } from "./usePortfolioDraft";

export function usePortfolioSections() {
  const draft = usePortfolioDraft();
  const section = usePortfolioEditorStore((s) => s.section);
  const setSection = usePortfolioEditorStore((s) => s.setSection);
  const setDrawer = usePortfolioEditorStore((s) => s.setDrawer);
  const setMsg = usePortfolioEditorStore((s) => s.setMsg);
  const serverSections = draft.data?.sections ?? [];
  const isHidden = (name: PortfolioSectionName) => {
    const row = serverSections.find((s) => s.key === SECTION_KEYS[name]);
    return row ? !row.visible : false;
  };
  const toggleSectionHidden = (name: PortfolioSectionName) => {
    if (!draft.data) return;
    const key = SECTION_KEYS[name];
    const next = serverSections.map((s) => ({
      key: s.key,
      visible: s.key === key ? !s.visible : s.visible,
      position: s.position,
    }));
    void draft.run(
      () => portfolioApi.patchSections(next, draft.data!.portfolio.version),
      `${name} ${isHidden(name) ? "shown" : "hidden"} in draft.`,
    );
  };
  return {
    sections: PORTFOLIO_SECTIONS,
    section, isHidden,
    selectSection: setSection,
    toggleSectionHidden,
    addSection: () => setMsg("All standard sections are already added."),
    openAppearance: () => setDrawer("appearance"),
  };
}
