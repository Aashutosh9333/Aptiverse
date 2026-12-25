"use client";
import type { ReactNode } from "react";
import { X } from "lucide-react";
import { usePortfolioAutosave } from "../hooks/usePortfolioAutosave";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { PortfolioLivePreview } from "./PortfolioLivePreview";
import { PortfolioSectionNavigator } from "./PortfolioSectionNavigator";
import { PreviewDeviceSwitcher } from "./PreviewDeviceSwitcher";

function sectionDescription(section: string): string {
  if (section === "Profile & Introduction") return "Introduce yourself and establish your professional identity.";
  if (section === "Engineering Evidence") return "Reference P12 evidence records — integrity preserved, self-reported work stays labelled.";
  if (section === "Featured Projects") return "Import existing projects instead of duplicating records.";
  return `Edit your ${section.toLowerCase()} section. Changes autosave as draft.`;
}

// Three-column editor layout: section navigator | active section | live preview.
export function PortfolioEditorLayout({ children }: { children: ReactNode }) {
  const draft = usePortfolioDraft();
  const { footerLabel } = usePortfolioAutosave();
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[220px_1fr_1fr]">
      <PortfolioSectionNavigator />
      <article className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-display text-xl font-bold">{draft.section}</h2>
        <p className="mb-4 text-sm text-muted">{sectionDescription(draft.section)}</p>
        {children}
        <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
          <button onClick={() => void draft.resetDraft()} className="text-sm font-semibold text-muted">Reset Changes</button>
          <span className="text-xs text-muted">{footerLabel}</span>
          <button onClick={() => void draft.saveSection()} className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">
            Save Section
          </button>
        </div>
      </article>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display font-bold">
            Live Preview{" "}
            <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">Draft Preview</span>
          </h2>
          <PreviewDeviceSwitcher />
        </div>
        <PortfolioLivePreview />
      </div>
    </div>
  );
}

// Shared overlay shells for the editor drawers and dialogs.
export function PortfolioDrawerShell({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <aside className="absolute right-0 top-0 h-full w-full max-w-sm overflow-y-auto bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Close drawer"><X size={20} /></button>
        </div>
        {children}
      </aside>
    </div>
  );
}

export function PortfolioDialogShell({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
