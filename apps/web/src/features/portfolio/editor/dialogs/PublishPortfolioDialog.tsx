"use client";
import { PortfolioDialogShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { usePortfolioPublishing } from "../hooks/usePortfolioPublishing";

// P18-Q Publish dialog — server publishes atomically (snapshot + history).
export function PublishPortfolioDialog() {
  const draft = usePortfolioDraft();
  const { publicUrl, visibility, validation, publish } = usePortfolioPublishing();
  const close = () => draft.setDialog(null);
  return (
    <PortfolioDialogShell title="Publish Portfolio" onClose={close}>
      <p className="mt-2 text-sm text-muted">
        Publish draft to {publicUrl}? Publishing is transactional — no partially published portfolio. Visibility: {visibility}.
        {visibility === "Shared link only"
          ? " Anyone with the link can view it; it will not appear in search or sitemap."
          : visibility === "Private"
            ? " Only you will be able to view it."
            : ""}
      </p>
      {!validation.valid ? (
        <ul className="mt-3 space-y-1 text-sm font-medium text-error" role="alert">
          {validation.errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}
      <button
        onClick={() => void publish().then((ok) => { if (ok) close(); })}
        className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white"
      >
        Publish Portfolio
      </button>
    </PortfolioDialogShell>
  );
}
