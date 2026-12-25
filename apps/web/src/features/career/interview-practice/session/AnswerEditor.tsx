"use client";
import { useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useInterviewStore } from "../store/interview-ui.store";
import { answerSchema } from "../validation/interview.schema";
import { btnGhost, input, label } from "../components/interview-ui";

export function AnswerEditor({ placeholder = "Structure your answer: short answer first, then explanation and a concrete example…" }: { placeholder?: string }) {
  const { session, setAnswer, setSelectedOptions, setMarked, saveState } = useInterviewStore();
  const [touched, setTouched] = useState(false);
  if (!session) return null;
  const q = session.questions[session.index];
  if (!q) return null;
  const value = session.answers[q.id] ?? "";
  const valid = answerSchema.safeParse(value).success;
  const options = q.options ?? [];
  const selected = session.selectedOptions?.[q.id] ?? [];
  const marked = Boolean(session.marked?.[q.id]);
  const multi = (q.kind ?? "").toUpperCase().includes("MULTI");
  const toggleOption = (option: string) => {
    if (multi) {
      setSelectedOptions(q.id, selected.includes(option)
        ? selected.filter((o) => o !== option)
        : [...selected, option]);
    } else {
      setSelectedOptions(q.id, [option]);
    }
  };
  return (
    <div className="space-y-3">
      {options.length ? (
        <fieldset>
          <legend className={label}>{multi ? "Select all that apply" : "Choose one"}</legend>
          <div className="space-y-2">
            {options.map((option) => (
              <label key={option} className={`flex cursor-pointer items-start gap-2.5 rounded-[10px] border px-3 py-2.5 text-sm ${selected.includes(option) ? "border-primary bg-pill/60 text-ink" : "border-border text-ink hover:bg-surface-subtle"}`}>
                <input type={multi ? "checkbox" : "radio"} name={`options-${q.id}`}
                  checked={selected.includes(option)} onChange={() => toggleOption(option)}
                  className="mt-0.5 h-4 w-4 accent-[var(--primary-filled)]" />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <div>
        <div className="flex items-center justify-between gap-2">
          <label className={label} htmlFor="answer-editor">{options.length ? "Explain your reasoning (optional)" : "Your answer"}</label>
          {session.live ? (
            <button type="button" className={`${btnGhost} px-2.5 py-1 text-xs`} aria-pressed={marked}
              onClick={() => setMarked(q.id, !marked)}>
              {marked ? <BookmarkCheck size={13} /> : <Bookmark size={13} />}
              {marked ? "Marked" : "Mark for review"}
            </button>
          ) : null}
        </div>
        <textarea id="answer-editor" rows={7} className={input} placeholder={placeholder} value={value}
          onChange={(e) => setAnswer(q.id, e.target.value)} onBlur={() => setTouched(true)} />
        <p className="mt-1 flex justify-between text-xs text-muted">
          <span>
            {touched && !valid && !options.length
              ? "Add a little more structure (10+ characters)."
              : session.live
                ? saveState === "saving" ? "Autosaving…" : saveState === "error" ? "Autosave failed — your text is kept here, keep typing to retry." : "Autosaves to your account as you type."
                : "Saved locally in this demo session."}
          </span>
          <span>{value.trim() ? value.trim().split(/\s+/).length : 0} words</span>
        </p>
      </div>
    </div>
  );
}
