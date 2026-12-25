"use client";
import { Card } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function ContentOverview() {
  const content = useOperationsStore((s) => s.content);
  const tiles = [
    { label: "Learning paths", value: "12", sub: "8 published · 4 unpublished" },
    { label: "Courses", value: "36", sub: "28 published" },
    { label: "Lessons", value: "428", sub: "Across all courses" },
    { label: "Pending reviews", value: String(content.filter((c) => c.status === "In Review").length + 6), sub: "Content awaiting review" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {tiles.map((t) => (
        <Card key={t.label} className="!p-4">
          <p className="text-xs font-medium text-muted">{t.label}</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">{t.value}</p>
          <p className="mt-0.5 text-xs text-muted">{t.sub}</p>
        </Card>
      ))}
    </div>
  );
}
