import { FolderGit2 } from "lucide-react";
import { projects } from "../data/dashboard.mock";
import { DashboardCard, viewAll } from "./DashboardCard";
export function ActiveProjects() {
  return (
    <DashboardCard title="Active Projects" action={viewAll("/projects", "View all projects")}>
                <div className="divide-y divide-border">
                  {projects.map((p) => (
                    <article key={p.name} className="flex flex-wrap items-center gap-3 py-4 first:pt-0 last:pb-0">
                      <span className="grid h-10 w-10 place-items-center rounded-lg bg-pill text-primary-strong"><FolderGit2 size={18} /></span>
                      <div className="min-w-0 flex-1 sm:min-w-48">
                        <h3 className="font-display font-bold">{p.name}</h3>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {p.tags.map((t) => <span key={t} className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted">{t}</span>)}
                        </div>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${p.status === "In Review" ? "bg-pill text-accent-cyan" : "bg-pill text-primary-strong"}`}>{p.status}</span>
                      <span className="hidden h-2 w-24 rounded-full bg-border md:block"><span style={{ width: `${p.pct}%` }} className="block h-2 rounded-full bg-primary-filled" /></span>
                      <span className="text-sm font-semibold">{p.pct}%</span>
                      <span className="text-xs text-muted">{p.updated}</span>
                    </article>
                  ))}
                </div>
              </DashboardCard>
  );
}
