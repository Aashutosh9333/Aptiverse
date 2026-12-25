import { BookOpenCheck, Clock, FileText, FolderOpen, MessageSquareText } from "lucide-react";
import { sampleOverview } from "../../data/research.mock";
export function ResearchMetrics() {
  const o = sampleOverview;
  const metrics = [
    { label: "Saved Papers", value: o.savedPapers, sub: `${o.addedThisMonth} added this month`, Icon: FileText },
    { label: "Collections", value: o.collections, sub: `${o.personalCollections} personal · ${o.sharedCollections} shared`, Icon: FolderOpen },
    { label: "Reading Queue", value: o.readingQueue, sub: `${o.currentlyReading} currently reading`, Icon: Clock },
    { label: "Completed Papers", value: o.completed, sub: `${o.completedPercent}% of library`, Icon: BookOpenCheck },
    { label: "Annotations", value: o.annotations, sub: `Across ${o.annotatedPapers} papers`, Icon: MessageSquareText },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
      {metrics.map(({ label, value, sub, Icon }) => (
        <section key={label} className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm text-muted">{label}</p>
            <Icon aria-hidden className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-ink">{value}</p>
          <p className="mt-1 text-xs text-muted">{sub}</p>
        </section>
      ))}
    </div>
  );
}
