"use client";
import type { ReactNode } from "react";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function CurriculumStudioLayout({ children }: { children: ReactNode }) {
  const message = useCurriculumStore((s) => s.message);
  const set = useCurriculumStore((s) => s.set);
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6">
      {children}
      {message && (
        <div role="status" className="fixed bottom-4 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm font-medium text-canvas shadow-xl">
          {message}
          <button onClick={() => set({ message: "" })} className="font-bold" aria-label="Dismiss">×</button>
        </div>
      )}
    </div>
  );
}
