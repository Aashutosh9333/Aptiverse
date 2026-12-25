"use client";
import { useState } from "react";
import { Btn, inputCls } from "../../shared/components/community-ui";
export function CodeBlockEditor({ onInsert }: { onInsert: (snippet: string) => void }) {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState("TypeScript");
  const [code, setCode] = useState("");
  if (!open) return <Btn variant="ghost" onClick={() => setOpen(true)}>Insert code block</Btn>;
  return (
    <div className="mt-2 space-y-2 rounded-xl border border-border bg-surface-subtle p-3">
      <label className="block text-xs font-medium text-muted">Language
        <select value={language} onChange={(e) => setLanguage(e.target.value)} className={`${inputCls} mt-1`}>
          {["TypeScript", "JavaScript", "Plain Text", "SQL", "Bash"].map((l) => <option key={l}>{l}</option>)}
        </select>
      </label>
      <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={4} placeholder="Paste code…"
        className={`${inputCls} font-mono`} aria-label="Code block content" />
      <div className="flex gap-2">
        <Btn variant="soft" onClick={() => { onInsert(`\n\`\`\`${language}\n${code}\n\`\`\`\n`); setCode(""); setOpen(false); }}>Insert</Btn>
        <Btn onClick={() => setOpen(false)}>Cancel</Btn>
      </div>
    </div>
  );
}
