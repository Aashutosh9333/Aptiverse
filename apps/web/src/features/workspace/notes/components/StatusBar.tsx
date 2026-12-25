
export function StatusBar() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-2.5 text-xs text-muted">
              <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-success" />All changes saved · Last saved just now</span>
              <span>486 words · 3 min read</span>
              <span className="hidden sm:block">Rich Text · Document Outline · Focus Mode · Keyboard Shortcuts</span>
            </footer>
  );
}
