
export function MarkdownEditor({ markdown, onMarkdown }: { markdown: string; onMarkdown: (m: string) => void }) {
  return (
    <textarea value={markdown} rows={24}
                  onChange={(e) => onMarkdown(e.target.value)}
                  className="w-full rounded-xl border border-border bg-canvas p-4 font-mono text-sm leading-relaxed outline-none focus:border-primary" />
  );
}
