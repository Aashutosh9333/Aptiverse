"use client";
import { PortfolioDialogShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { usePortfolioPublishing } from "../hooks/usePortfolioPublishing";

// P18-T Unpublish confirmation
export function UnpublishPortfolioDialog() {
  const draft = usePortfolioDraft();
  const { unpublish } = usePortfolioPublishing();
  const close = () => draft.setDialog(null);
  return (
    <PortfolioDialogShell title="Unpublish Portfolio?" onClose={close}>
      <p className="mt-2 text-sm text-muted">Public portfolio will go offline immediately and leave search/sitemap. Draft and evidence records are kept.</p>
      <button
        onClick={() => void unpublish().then(close)}
        className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white"
      >
        Unpublish
      </button>
    </PortfolioDialogShell>
  );
}
