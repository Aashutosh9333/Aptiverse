"use client";
import { PortfolioDialogShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { usePortfolioPublishing } from "../hooks/usePortfolioPublishing";

// P18-R Share dialog (real canonical URL)
export function SharePortfolioDialog() {
  const draft = usePortfolioDraft();
  const { publicUrl, visibility, share } = usePortfolioPublishing();
  const close = () => draft.setDialog(null);
  return (
    <PortfolioDialogShell title="Share Portfolio" onClose={close}>
      <p className="mt-2 text-sm text-muted">
        Share link: {publicUrl || "Choose a handle first."}
        {visibility === "Private"
          ? " Your portfolio is private — visitors will see a private state until you change visibility and publish."
          : visibility === "Shared link only"
            ? " Unlisted: anyone with this link can view; it is not in search or sitemap."
            : ""}
      </p>
      <button
        onClick={() => void share().then(close)}
        className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white"
      >
        Copy Share Link
      </button>
    </PortfolioDialogShell>
  );
}
