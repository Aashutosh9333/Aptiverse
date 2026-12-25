import type { ReactNode } from "react";
export function SettingsLayout({ nav, children, rail }: { nav: ReactNode; children: ReactNode; rail?: ReactNode }) {
  return (
    <div className={`grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)] ${rail ? "xl:grid-cols-[230px_minmax(0,1fr)_300px]" : ""}`}>
      <div className="lg:sticky lg:top-6 lg:self-start">{nav}</div>
      {children}
      {rail ? <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">{rail}</aside> : null}
    </div>
  );
}
