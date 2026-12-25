import type { ReactNode } from "react";
export function DiscussionThreadLayout({ main, inspector }: { main: ReactNode; inspector: ReactNode }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-4">{main}</div>
      <div className="min-w-0">{inspector}</div>
    </div>
  );
}
