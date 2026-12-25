import Link from "next/link";
import { quick } from "../data/dashboard.mock";
import { DashboardCard } from "./DashboardCard";
export function QuickAccess() {
  return (
    <DashboardCard title="Quick Access" className="mt-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
              {quick.map((q) => (
                <Link key={q.label} href={q.href} className="flex flex-col items-center gap-2.5 rounded-xl border border-border p-4 text-center text-sm font-medium hover:border-primary/60 hover:bg-pill/40">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-pill text-primary-strong"><q.icon size={19} /></span>
                  {q.label}
                </Link>
              ))}
            </div>
          </DashboardCard>
  );
}
