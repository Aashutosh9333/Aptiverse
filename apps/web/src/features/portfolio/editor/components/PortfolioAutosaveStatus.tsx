"use client";
import { usePortfolioAutosave } from "../hooks/usePortfolioAutosave";

export function PortfolioAutosaveStatus() {
  const { label } = usePortfolioAutosave();
  return <span className="text-sm text-muted">{label}</span>;
}
