export function DiscussionCodePreview({ code, language }: { code: string; language?: string }) {
  return (
    <div className="mt-3 overflow-hidden rounded-xl bg-code-surface">
      {language ? <div className="border-b border-border/20 px-4 py-1.5 font-mono text-xs text-muted">{language}</div> : null}
      <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-surface-subtle">{code}</pre>
    </div>
  );
}
