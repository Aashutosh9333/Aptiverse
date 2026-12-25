"use client";
import { CodeBlock } from "../../shared/components/CodeBlock";
import { RichContentRenderer } from "../../shared/components/RichContentRenderer";
import { useCommunityStore } from "../../store/community-ui.store";
import type { Answer } from "../../types/answer.types";
export function AnswerContent({ answer }: { answer: Answer }) {
  const set = useCommunityStore((s) => s.set);
  return (
    <div className="mt-3 space-y-3">
      <RichContentRenderer paragraphs={answer.body} />
      {answer.code ? <CodeBlock snippet={answer.code} onExpand={() => set({ dialog: "expanded-code", activeCode: answer.code ?? null })} /> : null}
    </div>
  );
}
