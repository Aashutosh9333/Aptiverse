import { Copy } from "lucide-react";
import { IMPLEMENTATION_CODE } from "../data/record.mock";

interface ImplementationPreviewProps {
  copied: boolean;
  onCopyCode: () => void;
}

/** P12 Implementation Preview: accepted CourseProgress source + copy. */
export function ImplementationPreview({ copied, onCopyCode }: ImplementationPreviewProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="flex items-center justify-between px-6 pt-5">
        <h2 className="font-display text-lg font-bold">Implementation Preview — CourseProgress.tsx</h2>
        <button onClick={onCopyCode}
          className="flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
          <Copy size={14} />{copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="m-5 mt-4 overflow-x-auto rounded-xl bg-code p-5 font-mono text-sm leading-6 text-white">{IMPLEMENTATION_CODE}</pre>
    </section>
  );
}
