"use client";
import { useRef, useState } from "react";
import { Btn, FieldError } from "../../shared/components/community-ui";
import { useContributionDraft } from "../../hooks/useContributionDraft";
import { extractMentions } from "../../utils/extractMentions";
import { ContributionToolbar } from "./ContributionToolbar";
import { ContributionPreview } from "./ContributionPreview";
import { CodeBlockEditor } from "./CodeBlockEditor";
import { MentionSelector } from "./MentionSelector";
import { ResourceReferenceSelector } from "./ResourceReferenceSelector";
import { DraftIndicator } from "./DraftIndicator";

export function ContributionEditor({ draftKey, placeholder, submitLabel, initial = "", onSubmit, onCancel, validate }: {
  draftKey: string; placeholder: string; submitLabel: string; initial?: string;
  onSubmit: (body: string) => boolean | void | Promise<boolean | void>; onCancel?: () => void;
  validate: (body: string) => string | undefined;
}) {
  const { draft, save, clear } = useContributionDraft(draftKey);
  const [text, setText] = useState(initial || draft);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const insert = (snippet: string) => {
    const el = ref.current;
    const next = el ? text.slice(0, el.selectionStart) + snippet + text.slice(el.selectionEnd) : text + snippet;
    setText(next); save(next);
  };
  const mentions = extractMentions(text);
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <ContributionToolbar onInsert={insert} />
      {preview ? <div className="p-3"><ContributionPreview text={text} /></div> : (
        <textarea ref={ref} value={text} rows={5} placeholder={placeholder} aria-label={placeholder}
          onChange={(e) => { setText(e.target.value); save(e.target.value); setError(undefined); }}
          className="w-full resize-y bg-surface px-4 py-3 text-[15px] text-ink outline-none" />
      )}
      <div className="px-4"><FieldError message={error} />
        {mentions.length ? <p className="pb-1 text-xs text-muted">Mentions: {mentions.map((m) => `@${m}`).join(", ")}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-1 border-t border-border px-3 py-2">
        <MentionSelector onInsert={insert} />
        <ResourceReferenceSelector onInsert={insert} />
        <CodeBlockEditor onInsert={insert} />
        <span className="ml-auto flex items-center gap-2">
          <DraftIndicator saved={text === draft} chars={text.length} />
          <Btn variant="ghost" onClick={() => setPreview(!preview)}>{preview ? "Edit" : "Preview"}</Btn>
          {onCancel ? <Btn onClick={() => { if (text.trim() && text !== initial) { if (window.confirm("Discard this draft?")) { clear(); onCancel(); } } else onCancel(); }}>Cancel</Btn> : null}
          <Btn variant="primary" disabled={submitting} onClick={async () => {
            const err = validate(text);
            if (err) { setError(err); return; }
            setSubmitting(true);
            try {
              const ok = await onSubmit(text.trim());
              if (ok !== false) { clear(); setText(""); }
            } catch {
              setError("Could not post. Your draft is kept — please retry.");
            } finally { setSubmitting(false); }
          }}>{submitting ? "Posting…" : submitLabel}</Btn>
        </span>
      </div>
      <p className="border-t border-border px-4 py-2 text-xs text-muted">Markdown supported · Draft autosaves on this device until posted</p>
    </div>
  );
}
