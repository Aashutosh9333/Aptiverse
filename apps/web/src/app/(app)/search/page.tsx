import type { Metadata } from "next";
import { Suspense } from "react";
import { GlobalSearch } from "@/features/search/GlobalSearch";

export const metadata: Metadata = {
  title: "Search",
  description: "Search learning paths, projects, community discussions and public profiles on Aptiverse.",
  alternates: { canonical: "/search" },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] space-y-4" aria-busy="true">
          <div className="h-10 w-64 animate-pulse rounded-xl bg-surface-subtle" />
          <div className="h-16 animate-pulse rounded-2xl bg-surface-subtle" />
          <div className="h-64 animate-pulse rounded-2xl bg-surface-subtle" />
        </div>
      }
    >
      <GlobalSearch />
    </Suspense>
  );
}
