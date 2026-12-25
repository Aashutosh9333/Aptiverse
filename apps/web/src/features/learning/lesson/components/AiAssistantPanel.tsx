import { Sparkles } from "lucide-react";
export function AiAssistantPanel() {
  return (
    <section className="rounded-2xl border border-accent-purple/40 bg-pill/50 p-5">
              <p className="flex items-center gap-2 font-display font-bold text-accent-purple"><Sparkles size={17} />AI Learning Assistant</p>
              <p className="mt-2 text-sm text-muted">Need help understanding closures or lexical scope?</p>
              <button className="mt-4 w-full rounded-[10px] bg-accent-purple py-2.5 text-sm font-semibold text-white">Ask AI Tutor</button>
              <p className="mt-2 text-center text-[11px] text-muted">Answers cite approved lesson sections</p>
            </section>
  );
}
