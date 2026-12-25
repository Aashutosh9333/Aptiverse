"use client";
import { usePortfolioEditorStore } from "../store/portfolioEditor.store";

export function usePortfolioPreview() {
  const device = usePortfolioEditorStore((s) => s.device);
  const setDevice = usePortfolioEditorStore((s) => s.setDevice);
  const fullPreview = usePortfolioEditorStore((s) => s.fullPreview);
  const setFullPreview = usePortfolioEditorStore((s) => s.setFullPreview);
  const handle = usePortfolioEditorStore((s) => s.data?.profile.handle);
  return {
    device, setDevice, fullPreview,
    openFullPreview: () => setFullPreview(true),
    closeFullPreview: () => setFullPreview(false),
    publicUrl: handle ? `/p/${handle}` : "Choose a handle to get your public URL",
  };
}
