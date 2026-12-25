"use client";
import { useState } from "react";
import { questionBank } from "../data/interview.mock";
import { useInterviewStore, defaultConfig } from "../store/interview-ui.store";
import { btnPrimary, card } from "../components/interview-ui";

export function CustomQuestionSet() {
  const { startSession, mode, bankQuestions } = useInterviewStore();
  const source = mode === "live" ? bankQuestions : questionBank;
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (id: string) => setPicked((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);
  const topics = [...new Set(source.filter((q) => picked.includes(q.id)).map((q) => q.topic))];
  return (
    <section className={card}>
      <h3 className="font-display font-bold text-ink">Build a custom question set</h3>
      <p className="mt-1 text-sm text-muted">Pick questions, then start a focused practice session on those topics.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {source.map((q) => (
          <button key={q.id} aria-pressed={picked.includes(q.id)} onClick={() => toggle(q.id)}
            className={`rounded-full border px-3 py-1.5 text-xs ${picked.includes(q.id) ? "border-primary bg-pill font-semibold text-primary-strong" : "border-border text-muted"}`}>
            {q.topic}: {q.title}
          </button>
        ))}
      </div>
      <button className={`${btnPrimary} mt-4`} disabled={picked.length === 0}
        onClick={() => startSession({ ...defaultConfig, type: source.find((q) => picked.includes(q.id))?.type ?? "technical", mode: "Self-paced", topics: topics.length ? topics : ["JavaScript"], category: source.find((q) => picked.includes(q.id))?.category })}>
        Start Custom Practice ({picked.length} picked)
      </button>
    </section>
  );
}
