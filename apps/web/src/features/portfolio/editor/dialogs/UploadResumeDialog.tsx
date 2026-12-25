"use client";
import { useRef, useState } from "react";
import { PortfolioDialogShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

export function UploadResumeDialog() {
  const draft = usePortfolioDraft();
  const [file, setFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const close = () => draft.setDialog(null);
  return (
    <PortfolioDialogShell title="Upload Resume" onClose={close}>
      <p className="mt-2 text-sm text-muted">
        PDF only, max 2 MB. Your resume stays private until you choose to show it on your published portfolio.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        aria-label="Resume PDF"
        className="mt-4 w-full text-sm"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <button
        disabled={!file}
        onClick={() =>
          file &&
          void draft
            .run(() => portfolioApi.uploadMedia("resume", file), "Resume uploaded (private by default).")
            .then((ok) => { if (ok) close(); })
        }
        className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50"
      >
        Save
      </button>
    </PortfolioDialogShell>
  );
}
