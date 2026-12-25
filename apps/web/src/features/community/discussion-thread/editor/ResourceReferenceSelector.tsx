"use client";
import { useState } from "react";
import { Link2 } from "lucide-react";
/** Insert a real Markdown link (no fabricated resource catalogue). */
export function ResourceReferenceSelector({ onInsert }: { onInsert: (snippet: string) => void }) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const insert = () => {
    let parsed: URL;
    try { parsed = new URL(url.trim()); } catch { setError("Enter a valid URL."); return; }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      setError("Only http(s) links can be shared."); return;
    }
    onInsert(`[${label.trim() || parsed.hostname}](${parsed.toString()}) `);
    setLabel(""); setUrl(""); setError(""); setOpen(false);
  };
  const inputCls = "w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary";
  return (
    <span className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-label="Insert a link"
        className="rounded-md p-1.5 text-muted hover:bg-surface-subtle hover:text-ink"><Link2 size={16} /></button>
      {open ? (
        <span className="absolute bottom-full left-0 z-20 mb-1 block w-72 space-y-2 rounded-xl border border-border bg-surface p-3 shadow-lg">
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Link text" aria-label="Link text" className={inputCls} />
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" aria-label="Link URL" className={inputCls} />
          {error ? <span className="block text-xs text-error-strong">{error}</span> : null}
          <button type="button" onClick={insert}
            className="rounded-[10px] bg-primary-filled px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-strong">
            Insert link
          </button>
        </span>
      ) : null}
    </span>
  );
}
