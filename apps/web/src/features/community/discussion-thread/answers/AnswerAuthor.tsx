import { DeveloperAvatar } from "../../shared/components/DeveloperAvatar";
import type { Answer } from "../../types/answer.types";
export function AnswerAuthor({ answer }: { answer: Answer }) {
  return (
    <div className="flex items-center gap-3">
      <DeveloperAvatar author={answer.author} />
      <div>
        <p className="text-sm font-semibold text-ink">{answer.author.name} <span className="font-normal text-muted">{answer.author.role}</span></p>
        <p className="text-xs text-muted">{answer.ago}{answer.edited ? " · edited" : ""}</p>
      </div>
      {answer.badge ? <span className="ml-auto rounded-full bg-pill px-2.5 py-1 text-xs font-medium text-primary-strong">{answer.badge}</span> : null}
    </div>
  );
}
