"use client";
import { X } from "lucide-react";
export function SharePortfolioDialog({ handle, visibility, onClose, onCopy }: {
  handle: string; visibility: string; onClose: () => void; onCopy: () => void;
}) {
  const url = typeof window !== "undefined" ? `${window.location.origin}/p/${handle}` : `/p/${handle}`;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog" aria-modal="true" aria-label="Share Portfolio">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Share Portfolio</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <p className="mt-2 break-all text-sm text-muted">Share link: {url}</p>
        {visibility === "unlisted" ? (
          <p className="mt-1 text-xs text-muted">Unlisted: anyone with this link can view it; it is not in search or sitemap.</p>
        ) : null}
        <button onClick={onCopy} className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white">Copy Share Link</button>
      </div>
    </div>
  );
}
