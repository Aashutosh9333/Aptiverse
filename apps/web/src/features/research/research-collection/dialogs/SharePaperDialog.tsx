"use client";
import { Copy, Link2 } from "lucide-react";
import { Btn, DialogShell, inputCls } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
export function SharePaperDialog() {
  const papers = useResearchStore((s) => s.papers);
  const dialogPaperId = useResearchStore((s) => s.dialogPaperId);
  const setDialog = useResearchStore((s) => s.setDialog);
  const showToast = useResearchStore((s) => s.showToast);
  const paper = papers.find((p) => p.id === dialogPaperId);
  if (!paper) return null;
  const shareUrl = `https://aptiverse.example/research/${paper.id}`;
  return (
    <DialogShell title="Share paper" onClose={() => setDialog(null)}>
      <p className="text-sm text-ink"><strong>{paper.title}</strong></p>
      <p className="mt-1 text-sm text-muted">
        Sharing sends the canonical metadata and source link only. Your notes, annotations and
        reading progress are never shared.
      </p>
      <label className="mt-4 block space-y-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">Share link (sample domain)</span>
        <input readOnly className={inputCls} value={shareUrl} onFocus={(e) => e.target.select()} />
      </label>
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn variant="primary" onClick={async () => {
          try { await navigator.clipboard.writeText(shareUrl); showToast("Share link copied."); }
          catch { showToast("Copy failed — select the link manually."); }
        }}><Copy aria-hidden className="h-4 w-4" />Copy link</Btn>
        <a href={paper.identifier.url} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle">
          <Link2 aria-hidden className="h-4 w-4" />Original source</a>
      </div>
    </DialogShell>
  );
}
