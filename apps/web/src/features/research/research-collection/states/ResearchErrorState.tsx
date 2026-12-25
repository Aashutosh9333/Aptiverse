"use client";
import { TriangleAlert } from "lucide-react";
import { Btn } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
export function ResearchErrorState({ message }: { message: string }) {
  const setError = useResearchStore((s) => s.setError);
  return (
    <div role="alert" className="rounded-2xl border border-error bg-error-soft p-8 text-center">
      <TriangleAlert aria-hidden className="mx-auto h-10 w-10 text-error-strong" />
      <h3 className="mt-3 font-display text-lg font-bold text-error-strong">Research library unavailable</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-error-strong">{message}</p>
      <Btn className="mt-4" onClick={() => setError(null)}>Retry</Btn>
    </div>
  );
}
