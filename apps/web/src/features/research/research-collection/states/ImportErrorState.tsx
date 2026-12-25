"use client";
import { TriangleAlert } from "lucide-react";
import { Btn } from "../../shared/components/research-ui";
export function ImportErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-error bg-error-soft p-5">
      <div className="flex items-start gap-3">
        <TriangleAlert aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-error-strong" />
        <div>
          <h3 className="font-display font-bold text-error-strong">Import could not be completed</h3>
          <p className="mt-1 text-sm text-error-strong">{message}</p>
          <Btn className="mt-3" onClick={onRetry}>Try again</Btn>
        </div>
      </div>
    </div>
  );
}
