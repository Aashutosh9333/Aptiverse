"use client";
import { useState } from "react";
import { Send } from "lucide-react";
import type { AssistantMessage } from "../../hooks/useResearchAssistant";
import { Btn, inputCls } from "../../shared/components/research-ui";
import { ResearchAIResponse } from "./ResearchAIResponse";
import { ResearchPromptSuggestions } from "./ResearchPromptSuggestions";
export function ResearchChat({ messages, busy, onAsk }: {
  messages: AssistantMessage[]; busy: boolean; onAsk: (q: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const submit = () => { if (draft.trim()) { onAsk(draft.trim()); setDraft(""); } };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-muted">Ask about papers in your library. Answers are simulated and source-labelled until an AI provider is connected.</p>
            <ResearchPromptSuggestions onPick={onAsk} />
          </div>
        ) : messages.map((message, i) => <ResearchAIResponse key={i} message={message} />)}
        {busy ? <p className="text-sm text-muted" aria-live="polite">Thinking…</p> : null}
      </div>
      <div className="mt-4 flex gap-2">
        <input className={inputCls} value={draft} onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
          placeholder="Ask about your research…" aria-label="Ask the research assistant" />
        <Btn variant="primary" onClick={submit} disabled={busy || !draft.trim()} aria-label="Send question">
          <Send aria-hidden className="h-4 w-4" /></Btn>
      </div>
    </div>
  );
}
