import type { ReactNode } from "react";
export function SettingsDangerZone({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-error bg-error-soft p-5">
      <h3 className="font-display text-base font-bold text-error-strong">{title}</h3>
      <p className="mb-4 mt-0.5 text-sm text-error-strong">{desc}</p>
      {children}
    </section>
  );
}
