"use client";
import { useState } from "react";
import { Check, Copy, Expand } from "lucide-react";
import type { CodeSnippet } from "../types/community.types";
export function CodeBlock({ snippet, onExpand, lineNumbers }: { snippet: CodeSnippet; onExpand?: () => void; lineNumbers?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(snippet.code); } catch { /* clipboard unavailable */ }
    setCopied(true); setTimeout(() => setCopied(false), 1600);
  };
  const lines = snippet.code.split("\n");
  return (
    <div className="overflow-hidden rounded-xl bg-code-surface">
      <div className="flex items-center justify-between border-b border-border/20 px-4 py-1.5">
        <span className="font-mono text-xs text-muted">{snippet.filename ?? snippet.language}</span>
        <span className="flex gap-1">
          <button onClick={copy} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-surface-subtle hover:bg-surface/10">
            {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}{copied ? "Copied" : "Copy"}
          </button>
          {onExpand ? (
            <button onClick={onExpand} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-surface-subtle hover:bg-surface/10">
              <Expand size={13} aria-hidden />Expand
            </button>
          ) : null}
        </span>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-surface-subtle">
        {lineNumbers ? lines.map((l, i) => (
          <span key={i} className="block"><span className="mr-4 inline-block w-6 select-none text-right text-muted">{i + 1}</span>{l || " "}</span>
        )) : snippet.code}
      </pre>
    </div>
  );
}
