"use client";
import type { NewDiscussionDraft } from "../hooks/useNewDiscussion";
import { inputCls } from "../components/feed-ui";
import { CodeBlockField } from "./CodeBlockField";
import { DiscussionTagPicker } from "./DiscussionTagPicker";
export function DiscussionForm({ draft, setDraft, errors }: {
  draft: NewDiscussionDraft; setDraft: (d: NewDiscussionDraft) => void; errors: Record<string, string>;
}) {
  const patch = (p: Partial<NewDiscussionDraft>) => setDraft({ ...draft, ...p });
  const patchOption = (i: number, value: string) =>
    patch({ pollOptions: draft.pollOptions.map((o, j) => (j === i ? value : o)) });
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-ink">Title</span>
        <input value={draft.title} onChange={(e) => patch({ title: e.target.value })} maxLength={180}
          placeholder={draft.type === "question" ? "Ask a specific question…" : "Give it a clear title…"} className={inputCls} />
        <span className="mt-1 flex justify-between text-xs"><span className="text-error-strong">{errors.title ?? ""}</span><span className="text-muted">{draft.title.length}/180</span></span>
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-ink">Body</span>
        <textarea value={draft.body} onChange={(e) => patch({ body: e.target.value })} rows={6}
          placeholder={draft.type === "resource"
            ? "Paste resource links with a note on why each one helped…"
            : draft.type === "article"
              ? "Use ## headings for sections — they build the table of contents…"
              : "Context, what you tried, and what kind of feedback you want…"} className={inputCls} />
        {errors.body ? <span className="mt-1 block text-xs text-error-strong">{errors.body}</span> : null}
      </label>
      <CodeBlockField code={draft.code} language={draft.codeLanguage}
        onCode={(code) => patch({ code })} onLanguage={(codeLanguage) => patch({ codeLanguage })} />
      {draft.type === "showcase" ? (
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-ink">Linked project ID (optional)</span>
          <input value={draft.projectId} onChange={(e) => patch({ projectId: e.target.value })}
            placeholder="Project ID from your workspace" className={inputCls} />
        </label>
      ) : null}
      <DiscussionTagPicker tags={draft.tags} categorySlug={draft.categorySlug}
        tagError={errors.tags} categoryError={errors.categorySlug}
        onTags={(tags) => patch({ tags })} onCategory={(categorySlug) => patch({ categorySlug })} />
      <div className="rounded-xl border border-border p-4">
        <label className="flex items-center gap-2 text-sm font-medium text-ink">
          <input type="checkbox" checked={draft.pollEnabled}
            onChange={(e) => patch({ pollEnabled: e.target.checked })} className="h-4 w-4" />
          Attach a poll
        </label>
        {draft.pollEnabled ? (
          <div className="mt-3 space-y-3">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink">Poll question</span>
              <input value={draft.pollQuestion} onChange={(e) => patch({ pollQuestion: e.target.value })}
                placeholder="What should readers vote on?" className={inputCls} />
            </label>
            {draft.pollOptions.map((option, i) => (
              <div key={i} className="flex gap-2">
                <input value={option} onChange={(e) => patchOption(i, e.target.value)}
                  placeholder={`Option ${i + 1}`} aria-label={`Poll option ${i + 1}`} className={inputCls} />
                {draft.pollOptions.length > 2 ? (
                  <button onClick={() => patch({ pollOptions: draft.pollOptions.filter((_, j) => j !== i) })}
                    aria-label={`Remove option ${i + 1}`}
                    className="shrink-0 rounded-[10px] border border-border px-3 text-sm text-muted">✕</button>
                ) : null}
              </div>
            ))}
            {errors.pollOptions ? <p className="text-xs text-error-strong">{errors.pollOptions}</p> : null}
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={() => patch({ pollOptions: [...draft.pollOptions, ""] })}
                className="text-sm font-medium text-primary hover:underline">+ Add option</button>
              <select aria-label="Poll selection mode" value={draft.pollSelectionMode}
                onChange={(e) => patch({ pollSelectionMode: e.target.value as "single" | "multiple" })}
                className={`${inputCls} w-auto`}>
                <option value="single">Single choice</option>
                <option value="multiple">Multiple choice</option>
              </select>
              <label className="flex items-center gap-2 text-sm text-muted">
                Closes
                <input type="datetime-local" value={draft.pollClosesAt}
                  onChange={(e) => patch({ pollClosesAt: e.target.value })}
                  className={`${inputCls} w-auto`} aria-label="Poll closing time" />
              </label>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
