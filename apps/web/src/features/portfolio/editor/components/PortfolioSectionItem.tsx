"use client";
import { Eye, EyeOff, GripVertical } from "lucide-react";
import type { PortfolioSectionName } from "../types/portfolio.types";

export function PortfolioSectionItem({
  name,
  active,
  hidden,
  onSelect,
  onToggleHidden,
}: {
  name: PortfolioSectionName;
  active: boolean;
  hidden: boolean;
  onSelect: (name: PortfolioSectionName) => void;
  onToggleHidden: (name: PortfolioSectionName) => void;
}) {
  return (
    <li className={`flex items-center gap-1 rounded-[10px] px-2 py-2 text-sm ${active ? "bg-pill font-semibold text-primary-strong" : "text-muted"}`}>
      <GripVertical size={14} className="shrink-0" />
      <button onClick={() => onSelect(name)} className="flex-1 truncate text-left">{name}</button>
      <button aria-label={`${hidden ? "Show" : "Hide"} ${name}`} onClick={() => onToggleHidden(name)}>
        {hidden ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </li>
  );
}
