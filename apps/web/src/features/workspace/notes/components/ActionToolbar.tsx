import { Bold, CheckSquare, Code2, Italic, Link2, List, ListOrdered, Plus, Quote, Redo2, Sparkles, Strikethrough, Table, Underline, Undo2 } from "lucide-react";

// B18 dead-interaction audit: these controls had no handlers and no
// accessible names. Real formatting lives in the Rich Text editor's own
// toolbar below, so this strip is honestly disabled + labelled instead of
// pretending to work. AI Assist stays disabled: B17 AI is skipped.
const FORMAT_TOOLS = [
  [Bold, "Bold"], [Italic, "Italic"], [Underline, "Underline"],
  [Strikethrough, "Strikethrough"], [Code2, "Inline code"], [List, "Bullet list"],
  [ListOrdered, "Numbered list"], [CheckSquare, "Checklist"], [Quote, "Quote"],
  [Link2, "Link"], [Table, "Table"],
] as const;
const NOTE = "Use the Rich Text editor toolbar below for formatting";

export function ActionToolbar() {
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-border px-4 py-2 text-muted">
      {([[Undo2, "Undo"], [Redo2, "Redo"]] as const).map(([Icon, label]) => (
        <button key={label} type="button" disabled aria-label={label} title={NOTE} className="rounded p-1.5 opacity-60"><Icon size={16} /></button>
      ))}
      <span className="mx-1 h-4 w-px bg-border" />
      <button type="button" disabled title={NOTE} className="rounded px-2 py-1 text-sm font-medium text-ink opacity-60">Paragraph ▾</button>
      <span className="mx-1 h-4 w-px bg-border" />
      {FORMAT_TOOLS.map(([Icon, label]) => (
        <button key={label} type="button" disabled aria-label={label} title={NOTE} className="rounded p-1.5 opacity-60"><Icon size={16} /></button>
      ))}
      <div className="ml-auto flex gap-2">
        <button type="button" disabled title="Insert Block is not available yet" className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-ink opacity-60"><Plus size={13} />Insert Block</button>
        <button type="button" disabled title="AI Assist is unavailable — AI arrives in a later version" className="flex items-center gap-1 rounded-lg bg-pill px-2.5 py-1 text-xs font-bold text-accent-purple opacity-60"><Sparkles size={13} />AI Assist</button>
      </div>
    </div>
  );
}
