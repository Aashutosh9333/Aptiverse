import type { ReactNode } from "react";
export function SettingsSection({ title, desc, badge, children }: { title: string; desc: string; badge?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
          <p className="mt-0.5 max-w-xl text-sm text-muted">{desc}</p>
        </div>
        {badge}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}
