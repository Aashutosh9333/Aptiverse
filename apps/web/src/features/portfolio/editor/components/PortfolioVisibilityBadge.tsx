"use client";
import { usePortfolioEditorStore } from "../store/portfolioEditor.store";
import { visibilityLabel } from "../types/portfolio.types";
import { resolvePortfolioVisibility } from "../utils/resolvePortfolioVisibility";

export function PortfolioVisibilityBadge() {
  const data = usePortfolioEditorStore((s) => s.data);
  if (!data) return null;
  const resolved = resolvePortfolioVisibility({
    visibility: visibilityLabel(data.portfolio.effectiveVisibility),
    published: data.portfolio.status === "published",
    draftDirty: data.portfolio.draftDirty,
  });
  return (
    <span title={resolved.description} className="rounded-full bg-pill px-3 py-1 text-xs font-semibold text-primary-strong">
      {resolved.publishLabel} · {resolved.visibilityLabel}
    </span>
  );
}
