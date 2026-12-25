"use client";
import { useState } from "react";
import { input, label } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";

const prompts = ["Cache invalidation vs stale course data", "Strong vs eventual consistency for progress", "Monolith vs microservices at this scale", "Rate limiting and abuse protection"];
export function TradeOffDiscussion() {
  const mode = useInterviewStore((s) => s.mode);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  if (mode === "live") return (
    <div className="space-y-2">
      <h4 className="font-display font-bold text-ink">Trade-off discussion</h4>
      <p className="text-sm text-muted">
        Cover these in your design notes above so they are saved and evaluated:
        {prompts.map((p) => ` ${p};`).join("")}
      </p>
    </div>
  );
  return (
    <div className="space-y-4">
      <h4 className="font-display font-bold text-ink">Trade-off discussion</h4>
      {prompts.map((p) => (
        <div key={p}>
          <label className={label} htmlFor={`to-${p}`}>{p}</label>
          <textarea id={`to-${p}`} rows={2} className={input} value={answers[p] ?? ""} onChange={(e) => setAnswers({ ...answers, [p]: e.target.value })} placeholder="Your reasoning…" />
        </div>
      ))}
    </div>
  );
}
