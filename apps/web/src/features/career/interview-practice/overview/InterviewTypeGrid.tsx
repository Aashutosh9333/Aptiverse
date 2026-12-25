"use client";
import { templates } from "../data/interview.mock";
import { useInterviewStore } from "../store/interview-ui.store";
import { InterviewTypeCard } from "./InterviewTypeCard";

export function InterviewTypeGrid() {
  const { mode, liveTemplates, practiceTypes } = useInterviewStore();
  const live = mode === "live";
  const items = live ? liveTemplates : templates;
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-display text-lg font-bold text-ink">Choose Your Interview</h2>
        <span className="text-xs text-muted">
          {live
            ? `${items.length} templates · ${practiceTypes.filter((t) => t.available !== false).length} of ${practiceTypes.length} categories available`
            : "6 formats available"}
        </span>
      </div>
      {live && items.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">
          No interview templates are available from the server yet. Use Customize Interview to start a session by category.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((t) => <InterviewTypeCard key={t.id ?? t.type} template={t} />)}
        </div>
      )}
    </section>
  );
}
