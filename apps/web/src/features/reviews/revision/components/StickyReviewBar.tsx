interface Props {
  draftSaved: boolean;
  passed: number;
  requiredTotal: number;
  editable: boolean;
  onSaveDraft: () => void;
  onToggleSubmit: () => void;
}

/** P11 sticky bottom bar: draft status + save/submit. */
export function StickyReviewBar({ draftSaved, passed, requiredTotal, editable, onSaveDraft, onToggleSubmit }: Props) {
  if (!editable) return null;
  return (
    <div className="sticky bottom-16 z-30 mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface/95 px-5 py-3.5 shadow-lg backdrop-blur lg:bottom-4">
      <span className="text-sm font-medium text-muted">
        {draftSaved ? "Draft saved" : "Unsaved draft changes"} · {passed}/{requiredTotal} required criteria passed
      </span>
      <div className="ml-auto flex gap-2">
        <button onClick={onSaveDraft} className="rounded-[10px] border border-border px-3.5 py-2 text-sm font-semibold">Save Draft</button>
        <button onClick={onToggleSubmit} className="rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-semibold text-white hover:bg-primary-strong">Submit Review</button>
      </div>
    </div>
  );
}
