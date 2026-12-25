"use client";
import { inputCls } from "../components/feed-ui";
const LANGS = ["typescript", "javascript", "tsx", "sql", "python", "bash", "text"];
export function CodeBlockField({ code, language, onCode, onLanguage }: {
  code: string; language: string; onCode: (c: string) => void; onLanguage: (l: string) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm font-medium text-ink">Code block (optional)</span>
        <select aria-label="Code language" value={language} onChange={(e) => onLanguage(e.target.value)} className={`${inputCls} w-auto py-1`}>
          {LANGS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>
      <textarea value={code} onChange={(e) => onCode(e.target.value)} rows={5} spellCheck={false}
        placeholder="// Paste a minimal example…" aria-label="Code block"
        className="w-full rounded-[10px] bg-code-surface p-3 font-mono text-sm text-surface-subtle outline-none" />
    </div>
  );
}
