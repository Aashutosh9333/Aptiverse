"use client";
import { ChevronRight } from "lucide-react";
import { useOperationsOverview } from "../hooks/useOperationsOverview";
import { useOperationsStore } from "../store/operations-ui.store";
import type { AdminViewId } from "../types/operations.types";
import { Card } from "./ops-ui";

export function ActionRequired() {
  const setView = useOperationsStore((s) => s.setView);
  const tickets = useOperationsStore((s) => s.tickets);
  const { highPriority, failedJobs } = useOperationsOverview();
  const items: { label: string; view: AdminViewId }[] = [
    { label: `${highPriority} high-priority moderation cases`, view: "moderation" },
    { label: "7 curriculum reviews awaiting approval", view: "content" },
    { label: "24 engineering submissions awaiting review", view: "engineering" },
    { label: `${failedJobs} failed background jobs`, view: "background-jobs" },
    { label: `${tickets.filter((t) => t.status !== "Resolved").length + 5} open support requests`, view: "support" },
  ];
  return (
    <Card title="Action Required">
      <ul className="divide-y divide-border/60">
        {items.map((i) => (
          <li key={i.label}>
            <button onClick={() => setView(i.view)} className="flex w-full items-center gap-2 py-2.5 text-left text-sm text-ink hover:text-primary-strong">
              <span className="flex-1">{i.label}</span>
              <ChevronRight size={16} className="text-muted" />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
