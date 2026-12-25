import { BookOpen, Github, Sparkles } from "lucide-react";

export function BoardPageHeader() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Open Source</h1>
        <p className="mt-1 text-muted">Contribute to real projects, solve engineering challenges and build evidence of your skills.</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-primary">
          <Sparkles size={15} />Learn by contributing. Grow through feedback.
        </p>
      </div>
      <div className="flex gap-2">
        <button className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold"><BookOpen size={16} />Contribution Guide</button>
        <button className="flex items-center gap-2 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong"><Github size={16} />Connect GitHub</button>
      </div>
    </div>
  );
}
