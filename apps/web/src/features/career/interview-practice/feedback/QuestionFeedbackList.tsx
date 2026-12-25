"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useInterviewStore } from "../store/interview-ui.store";
import { Badge, card } from "../components/interview-ui";
import { AnswerComparison } from "./AnswerComparison";

export function QuestionFeedbackList() {
  const feedback = useInterviewStore((s) => s.feedback);
  const [open, setOpen] = useState<string | null>(feedback.questionFeedback[0]?.questionId ?? null);
  return (
    <section className={card}>
      <h3 className="mb-3 font-display font-bold text-ink">Question-by-question feedback</h3>
      <div className="divide-y divide-border">
        {feedback.questionFeedback.map((item) => (
          <div key={item.questionId} className="py-3">
            <button className="flex w-full items-center justify-between gap-3 text-left" onClick={() => setOpen(open === item.questionId ? null : item.questionId)} aria-expanded={open === item.questionId}>
              <span className="text-sm font-medium text-ink">{item.title}</span>
              <span className="flex items-center gap-2">{item.score != null
                    ? <Badge tone={item.score >= 75 ? "success" : "warning"}>{item.score}/100</Badge>
                    : <Badge tone={item.yourAnswer === "(no answer recorded)" ? "warning" : "success"}>{item.yourAnswer === "(no answer recorded)" ? "Not answered" : "Answered"}</Badge>}<ChevronDown size={16} className={`text-muted transition-transform ${open === item.questionId ? "rotate-180" : ""}`} /></span>
            </button>
            {open === item.questionId ? (
              <div className="mt-3 space-y-3">
                <AnswerComparison item={item} />
                <p className="text-sm text-ink"><strong>Strength:</strong> {item.strengths}</p>
                <p className="text-sm text-ink"><strong>Improve:</strong> {item.improve}</p>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
