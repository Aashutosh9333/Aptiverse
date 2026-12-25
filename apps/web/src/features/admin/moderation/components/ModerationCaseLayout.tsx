"use client";
import type { ReactNode } from "react";
export function ModerationCaseLayout({ header, banner, strip, tabs, main, inspector }: {
  header: ReactNode; banner: ReactNode; strip: ReactNode; tabs: ReactNode; main: ReactNode; inspector: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-4 p-4 sm:p-6">
      {header}
      {banner}
      {strip}
      {tabs}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">{main}</div>
        <aside className="space-y-4">{inspector}</aside>
      </div>
    </div>
  );
}
