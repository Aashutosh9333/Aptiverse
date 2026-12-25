import { Code2, FolderGit2, GitPullRequest, ShieldCheck } from "lucide-react";

const ICONS = [FolderGit2, ShieldCheck, GitPullRequest, Code2];
export function PortfolioAchievementMetrics({ metrics }: { metrics: { value: string; label: string }[] }) {
  return (
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Achievement metrics">
      {metrics.map((m, i) => {
        const Icon = ICONS[i % ICONS.length];
        return (
          <article key={m.label} className="flex items-center justify-between rounded-2xl border border-border bg-surface p-4">
            <div><p className="font-display text-[26px] font-bold leading-none">{m.value}</p><p className="mt-1 text-xs text-muted">{m.label}</p></div>
            <span className="rounded-xl bg-pill p-2.5 text-primary"><Icon size={20} /></span>
          </article>
        );
      })}
    </section>
  );
}
