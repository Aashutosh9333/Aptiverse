"use client";
import { Sparkles, X } from "lucide-react";
import { usePaperInspector } from "../../hooks/usePaperInspector";
import { useResearchAssistant } from "../../hooks/useResearchAssistant";
import { SampleBadge } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import { ResearchChat } from "./ResearchChat";
import { ResearchScopeSelector } from "./ResearchScopeSelector";
export function ResearchAssistantPanel() {
  const setAssistantOpen = useResearchStore((s) => s.setAssistantOpen);
  const { paper } = usePaperInspector();
  const { scope, setScope, messages, busy, ask } = useResearchAssistant();
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" role="dialog" aria-modal="true" aria-label="AI Research Assistant">
      <div className="flex h-full w-full max-w-md flex-col bg-surface p-6 shadow-xl">
        <div className="flex items-center gap-2">
          <Sparkles aria-hidden className="h-5 w-5 text-accent-purple" />
          <h2 className="flex-1 font-display text-xl font-bold text-ink">AI Research Assistant</h2>
          <SampleBadge>Simulated</SampleBadge>
          <button type="button" aria-label="Close assistant" onClick={() => setAssistantOpen(false)}
            className="rounded-lg px-2 py-1 text-muted hover:bg-surface-subtle"><X aria-hidden className="h-5 w-5" /></button>
        </div>
        <p className="mt-2 text-xs text-muted">
          No AI provider is connected. Responses are generated locally from sample abstracts and always cite their source paper.
        </p>
        <div className="mt-4">
          <ResearchScopeSelector scope={scope} onChange={setScope} selectedTitle={paper?.title} />
        </div>
        <div className="mt-4 flex min-h-0 flex-1 flex-col">
          <ResearchChat messages={messages} busy={busy} onAsk={ask} />
        </div>
      </div>
    </div>
  );
}
