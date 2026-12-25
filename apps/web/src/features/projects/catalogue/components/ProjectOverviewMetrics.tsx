import { CheckCircle2, Code2, FolderGit2, ShieldCheck } from "lucide-react";

interface Props {
  available: number | null;
  activeCount: number;
  completedCount: number;
  verifiedCount: number;
  signedIn: boolean;
}

export function ProjectOverviewMetrics({ available, activeCount, completedCount, verifiedCount, signedIn }: Props) {
  const personal = (value: number) => (signedIn ? String(value) : "—");
  const metrics = [
    { icon: FolderGit2, label: "Available Projects", value: available === null ? "…" : String(available) },
    { icon: Code2, label: "Active Projects", value: personal(activeCount) },
    { icon: CheckCircle2, label: "Completed Projects", value: personal(completedCount) },
    { icon: ShieldCheck, label: "Reviewed Projects", value: personal(verifiedCount) },
  ];
  return (
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Project overview">
      {metrics.map((m) => (
        <article key={m.label} className="flex items-center justify-between rounded-2xl border border-border bg-surface p-4">
          <div><p className="text-xs text-muted">{m.label}</p><p className="mt-1 font-display text-[26px] font-bold leading-none">{m.value}</p></div>
          <span className="rounded-xl bg-pill p-2.5 text-primary"><m.icon size={20} /></span>
        </article>
      ))}
    </section>
  );
}
