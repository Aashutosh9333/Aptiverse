import Link from "next/link";
import { CheckCircle2, Plus } from "lucide-react";
import { plan } from "../data/dashboard.mock";
import { DashboardCard } from "./DashboardCard";
export function TodaysPlan() {
  return (
    <DashboardCard title="Today's Plan" action={<button aria-label="Add task" className="grid h-8 w-8 place-items-center rounded-lg border border-border"><Plus size={16} /></button>}>
                <p className="text-sm text-muted">3 of 5 tasks completed</p>
                <div className="mt-2 h-2 rounded-full bg-border"><div className="h-2 w-3/5 rounded-full bg-primary-filled" /></div>
                <ul className="mt-4 space-y-3 text-sm">
                  {plan.map((t) => (
                    <li key={t.t} className="flex items-center gap-2.5">
                      {t.done ? <CheckCircle2 size={18} className="shrink-0 text-primary" /> : <span className="h-[18px] w-[18px] shrink-0 rounded border-2 border-border" />}
                      <span className={t.done ? "text-muted line-through" : "font-medium"}>{t.t}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/workspace" className="mt-5 block rounded-[10px] border border-border py-2.5 text-center text-sm font-semibold hover:border-primary">View My Workspace</Link>
              </DashboardCard>
  );
}
