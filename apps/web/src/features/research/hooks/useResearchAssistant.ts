"use client";
import { useState } from "react";
import { researchAssistantApi } from "../services/researchAssistant.api";
import { useResearchStore } from "../store/research-ui.store";

export interface AssistantMessage { role: "user" | "assistant"; text: string; sources: string[]; }
export function useResearchAssistant() {
  const papers = useResearchStore((s) => s.papers);
  const [scope, setScope] = useState<"library" | "selected">("library");
  const selectedPaperId = useResearchStore((s) => s.selectedPaperId);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const ask = (question: string) => {
    if (!question.trim() || busy) return;
    setMessages((m) => [...m, { role: "user", text: question, sources: [] }]);
    setBusy(true);
    setTimeout(() => {
      const pool = scope === "selected" ? papers.filter((p) => p.id === selectedPaperId) : papers;
      const hit = pool.find((p) => question.toLowerCase().split(/\W+/).some((w) => w.length > 4 &&
        (p.title + " " + p.tags.join(" ") + " " + p.abstract).toLowerCase().includes(w))) ?? pool[0];
      setMessages((m) => [...m, {
        role: "assistant",
        text: hit
          ? `Simulated assistant (no AI provider connected). Based on your ${scope === "selected" ? "selected paper" : "library"}, start with “${hit.title}” (${hit.year}): ${hit.abstract}`
          : "Simulated assistant (no AI provider connected). Save a paper first, then ask again.",
        sources: hit ? [`${hit.title} — ${hit.identifier.label}`] : [],
      }]);
      setBusy(false);
    }, 700);
  };
  return { scope, setScope, messages, busy, ask, endpoint: researchAssistantApi.endpoints.createSession };
}
