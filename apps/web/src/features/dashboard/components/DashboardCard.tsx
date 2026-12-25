import Link from "next/link";
import type { ReactNode } from "react";

export function DashboardCard({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-border bg-surface p-5 ${className}`}>
      {title ? (
        <div className="mb-4 flex items-center justify-between gap-3">

      

          <h2 className="font-display font-bold">{title}</h2>{action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export const viewAll = (href: string, label = "View all") => (
  <Link href={href} className="text-sm font-semibold text-primary">{label}</Link>
);
