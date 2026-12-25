export function DraftIndicator({ saved, chars }: { saved: boolean; chars: number }) {
  return <span className="text-xs text-muted">{saved ? "Draft saved locally" : "Unsaved changes"} · {chars} characters</span>;
}
