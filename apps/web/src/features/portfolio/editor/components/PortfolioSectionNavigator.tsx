"use client";
import { Plus } from "lucide-react";
import { usePortfolioSections } from "../hooks/usePortfolioSections";
import { PortfolioSectionItem } from "./PortfolioSectionItem";

export function PortfolioSectionNavigator() {
  const { sections, section, isHidden, selectSection, toggleSectionHidden, addSection, openAppearance } = usePortfolioSections();
  return (
    <aside className="rounded-2xl border border-border bg-surface p-4">
      <h2 className="font-display font-bold">Sections</h2>
      <p className="text-xs text-muted">Manage your portfolio content.</p>
      <ul className="mt-3 space-y-1">
        {sections.map((s) => (
          <PortfolioSectionItem
            key={s}
            name={s}
            active={section === s}
            hidden={isHidden(s)}
            onSelect={selectSection}
            onToggleHidden={toggleSectionHidden}
          />
        ))}
      </ul>
      <button onClick={addSection} className="mt-3 flex w-full items-center justify-center gap-1 rounded-[10px] border border-border py-2.5 text-sm font-semibold">
        <Plus size={15} /> Add Section
      </button>
      <button onClick={openAppearance} className="mt-2 w-full rounded-[10px] py-2 text-sm font-medium text-muted">
        Portfolio Settings
      </button>
    </aside>
  );
}
