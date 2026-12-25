"use client";
import Link from "next/link";
import { ExternalLink, Eye, Upload } from "lucide-react";
import { usePortfolioPreview } from "../hooks/usePortfolioPreview";
import { usePortfolioPublishing } from "../hooks/usePortfolioPublishing";
import { usePortfolioEditorStore } from "../store/portfolioEditor.store";
import { PortfolioAutosaveStatus } from "./PortfolioAutosaveStatus";
import { PortfolioVisibilityBadge } from "./PortfolioVisibilityBadge";

export function PortfolioEditorHeader() {
  const { published } = usePortfolioPublishing();
  const { openFullPreview } = usePortfolioPreview();
  const handle = usePortfolioEditorStore((s) => s.data?.profile.handle);
  const setDialog = usePortfolioEditorStore((s) => s.setDialog);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-[28px] font-bold leading-tight">Portfolio Editor</h1>
        <PortfolioVisibilityBadge />
        <PortfolioAutosaveStatus />
      </div>
      <p className="mt-1 text-sm text-muted">
        Build a professional portfolio that showcases your engineering skills, projects and review-backed achievements.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {handle ? (
          <Link
            href={`/p/${handle}`}
            className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold"
          >
            <ExternalLink size={15} /> View Public Portfolio
          </Link>
        ) : null}
        <button onClick={openFullPreview} className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold">
          <Eye size={15} /> Preview
        </button>
        <button onClick={() => setDialog("publish")} className="flex items-center gap-2 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">
          <Upload size={15} /> Publish Changes
        </button>
        <button onClick={() => setDialog("share")} className="rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold">
          Share
        </button>
        {published ? (
          <button onClick={() => setDialog("unpublish")} className="rounded-[10px] border border-error px-4 py-2.5 text-sm font-semibold text-error">
            Unpublish
          </button>
        ) : null}
      </div>
    </div>
  );
}
