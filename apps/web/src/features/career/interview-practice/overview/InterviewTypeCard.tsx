"use client";
import { Code2, MessagesSquare, Network, Presentation, Rocket, Users } from "lucide-react";
import { useInterviewStore, defaultConfig } from "../store/interview-ui.store";
import type { InterviewTemplate } from "../types/interview.types";
import { card } from "../components/interview-ui";

const icons = { technical: MessagesSquare, coding: Code2, "system-design": Network, behavioral: Users, project: Presentation, "full-mock": Rocket, voice: MessagesSquare, resume: Presentation, "job-specific": Rocket, peer: Users };
export function InterviewTypeCard({ template }: { template: InterviewTemplate }) {
  const startSession = useInterviewStore((s) => s.startSession);
  const Icon = icons[template.type];
  return (
    <article className={`${card} flex flex-col`}>
      <span className="mb-3 inline-flex w-fit rounded-[10px] bg-pill p-2 text-primary"><Icon size={18} /></span>
      <h3 className="font-display font-bold text-ink">{template.title}</h3>
      <p className="mt-1 flex-1 text-sm text-muted">{template.topics}</p>
      <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
        <span className="text-xs text-muted">{template.duration}{template.questionCount ? ` · ${template.questionCount} questions` : ""}</span>
        <button className="text-sm font-semibold text-primary hover:text-primary-strong"
          onClick={() => startSession({ ...defaultConfig, type: template.type, mode: "Self-paced", durationMin: template.durationMin, templateId: template.id, category: template.category, difficulty: template.difficulty ?? defaultConfig.difficulty })}>{template.action}</button>
      </div>
    </article>
  );
}
