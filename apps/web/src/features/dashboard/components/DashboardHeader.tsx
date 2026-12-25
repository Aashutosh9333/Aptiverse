import { Plus } from "lucide-react";
export function DashboardHeader({ firstName }: { firstName: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-muted">Wednesday, December 23, 2026 · Sample data</p>
              <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">Good morning, {firstName}!</h1>
              <p className="mt-1 text-muted">Stay consistent, keep building, and make progress toward your goals.</p>
            </div>
            <div className="flex gap-2">
              <button className="rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold">Customize Dashboard</button>
              <button className="flex items-center gap-1.5 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong"><Plus size={16} />Quick Add</button>
            </div>
          </div>
  );
}
