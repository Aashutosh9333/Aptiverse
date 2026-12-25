"use client";
import { useNewDiscussion } from "../hooks/useNewDiscussion";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import { Btn, DrawerShell } from "../components/feed-ui";
import { DiscussionForm } from "../forms/DiscussionForm";
import { DiscussionPreview } from "../forms/DiscussionPreview";
import { DiscussionTypeSelector } from "../forms/DiscussionTypeSelector";
const STEPS = ["Type", "Write", "Preview"];
export function NewDiscussionDrawer() {
  const set = useFeedStore((s) => s.set);
  const { step, setStep, draft, setDraft, errors, validate, publish, saveDraft, isPending } = useNewDiscussion();
  return (
    <DrawerShell title="New Discussion" onClose={() => set({ drawer: null })}>
      <ol className="mb-5 flex gap-2" aria-label="Progress">
        {STEPS.map((label, i) => (
          <li key={label} className={`flex-1 rounded-full py-1 text-center text-xs font-medium ${i <= step ? "bg-pill text-primary-strong" : "bg-surface-subtle text-muted"}`}>
            {i + 1}. {label}
          </li>
        ))}
      </ol>
      {step === 0 ? <DiscussionTypeSelector value={draft.type} onChange={(type) => setDraft({ ...draft, type })} /> : null}
      {step === 1 ? <DiscussionForm draft={draft} setDraft={setDraft} errors={errors} /> : null}
      {step === 2 ? <DiscussionPreview draft={draft} /> : null}
      <div className="mt-6 flex flex-wrap justify-between gap-2">
        <Btn onClick={() => (step === 0 ? set({ drawer: null }) : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</Btn>
        <span className="flex gap-2">
          {step > 0 ? (
            <Btn disabled={isPending} onClick={saveDraft}>{isPending ? "Saving…" : "Save Draft"}</Btn>
          ) : null}
          {step < 2
            ? <Btn variant="primary" onClick={() => { if (step === 0 || validate()) setStep(step + 1); }}>Continue</Btn>
            : <Btn variant="primary" disabled={isPending} onClick={publish}>{isPending ? "Publishing…" : "Publish Discussion"}</Btn>}
        </span>
      </div>
      <p className="mt-3 text-xs text-muted">
        Drafts are visible only to you until published. Creating a discussion earns
        no community reputation by itself.
      </p>
    </DrawerShell>
  );
}
