"use client";
import type { ReactNode } from "react";
import { InstitutionHeader } from "./InstitutionHeader";
import { InstitutionSidebar } from "./InstitutionSidebar";
export function InstitutionLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <InstitutionSidebar />
      <div className="min-w-0 flex-1 space-y-5">
        <InstitutionHeader />
        {children}
      </div>
    </div>
  );
}
