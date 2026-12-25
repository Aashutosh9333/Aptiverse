import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
export function LessonNavigation({ completed, focus, onSetCompleted, onToggleFocus, onComplete }: { completed: boolean; focus: boolean; onSetCompleted: (v: boolean) => void; onToggleFocus: () => void; onComplete: () => void }) {
  return (
    <footer className="mt-10 flex flex-wrap items-center gap-3 border-t border-border pt-5">
              <Link href="/learn/javascript" className="flex items-center gap-2 text-sm">
                <ArrowLeft size={16} className="text-muted" />
                <span><span className="block text-xs text-muted">Previous</span><b>Scope and Scope Chain</b></span>
              </Link>
              <label className="mx-auto flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={completed} onChange={(e) => onSetCompleted(e.target.checked)} className="h-4 w-4 accent-[#4A58E8]" />
                Mark as Complete
              </label>
              <button onClick={onToggleFocus} className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">{focus ? "Exit focus" : "Focus mode"}</button>
              <Link href="/learn/javascript" onClick={onComplete}
                className={`flex items-center gap-2 rounded-[10px] px-5 py-3 text-sm font-semibold text-white ${completed ? "bg-success" : "bg-primary-filled hover:bg-primary-strong"}`}>
                <span className="text-right"><span className="block text-[11px] font-medium opacity-80">Complete &amp; Continue</span>Hoisting and Execution Context</span>
                <ArrowRight size={17} />
              </Link>
            </footer>
  );
}
