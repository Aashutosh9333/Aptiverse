import type { ReactNode } from "react";
export function ResearchWorkspaceLayout({ sidebar, main, inspector }: {
  sidebar?: ReactNode; main: ReactNode; inspector?: ReactNode;
}) {
  if (!sidebar && !inspector) return <div className="min-w-0">{main}</div>;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[250px_minmax(0,1fr)] 2xl:grid-cols-[260px_minmax(0,1fr)_370px]">
      {sidebar ? <aside className="min-w-0">{sidebar}</aside> : null}
      <div className="min-w-0">{main}</div>
      {inspector ? <aside className="min-w-0 lg:col-span-2 2xl:col-span-1">{inspector}</aside> : null}
    </div>
  );
}
