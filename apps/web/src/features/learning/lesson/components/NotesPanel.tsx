
export function NotesPanel({ note, savedAt, onNote }: { note: string; savedAt: string | null; onNote: (n: string) => void }) {
  return (
    <div className="mt-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold">My Notes — Closures</h2>
                  <span className="text-xs text-muted">{savedAt ? `Saved locally · ${savedAt}` : "Autosaves locally in this prototype"}</span>
                </div>
                <textarea value={note} onChange={(e) => onNote(e.target.value)} rows={12}
                  placeholder={"Write in your own words…\n\nDefinition:\nExample:\nPredicted output:\nEdge cases:\nInterview notes:"}
                  className="mt-3 w-full rounded-xl border border-border bg-canvas p-4 leading-relaxed outline-none focus:border-primary" />
                <p className="mt-2 text-xs text-muted">Personal notes stay separate from official lesson material. Use [[Closures]] and [[Scope]] backlinks in the full editor.</p>
              </div>
  );
}
