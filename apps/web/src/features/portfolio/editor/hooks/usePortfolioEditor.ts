"use client";
import { usePortfolioEditorStore } from "../store/portfolioEditor.store";

export function usePortfolioEditor() {
  const section = usePortfolioEditorStore((s) => s.section);
  const msg = usePortfolioEditorStore((s) => s.msg);
  const drawer = usePortfolioEditorStore((s) => s.drawer);
  const dialog = usePortfolioEditorStore((s) => s.dialog);
  const fullPreview = usePortfolioEditorStore((s) => s.fullPreview);
  const setDrawer = usePortfolioEditorStore((s) => s.setDrawer);
  const setDialog = usePortfolioEditorStore((s) => s.setDialog);
  const setFullPreview = usePortfolioEditorStore((s) => s.setFullPreview);
  return {
    section, msg, drawer, dialog, fullPreview,
    openDrawer: setDrawer, closeDrawer: () => setDrawer(null),
    openDialog: setDialog, closeDialog: () => setDialog(null),
    closeFullPreview: () => setFullPreview(false),
  };
}
