"use client";
import { usePortfolioEditorStore } from "../store/portfolioEditor.store";

export function usePortfolioAutosave() {
  const saveState = usePortfolioEditorStore((s) => s.saveState);
  const label =
    saveState === "saving" ? "Saving draft…"
    : saveState === "saved" ? "☁ Draft saved"
    : saveState === "conflict" ? "⚠ Draft conflict — reloaded latest"
    : saveState === "error" ? "⚠ Autosave failed"
    : "☁ Draft autosaves to server";
  return { saveState, label, footerLabel: label };
}
