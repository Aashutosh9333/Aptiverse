import type { AssistantMessage } from "../../hooks/useResearchAssistant";
import { ResearchSourceReference } from "./ResearchSourceReference";
export function ResearchAIResponse({ message }: { message: AssistantMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={`max-w-[92%] rounded-2xl p-3.5 text-sm leading-relaxed ${isUser
      ? "ml-auto bg-primary-filled text-white" : "bg-surface-subtle text-ink"}`}>
      <p>{message.text}</p>
      {message.sources.map((source) => <ResearchSourceReference key={source} source={source} />)}
    </div>
  );
}
