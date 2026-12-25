import { AppShell } from "@/components/layout/AppShell";
import type { Metadata } from "next";
import type { ReactNode } from "react";

// B18 phase 17: authenticated/app surfaces are private by default — noindex
// unless a child page explicitly opts in with its own metadata (community,
// projects catalogue, search do; they are the sitemap-eligible surfaces).
// robots.txt is crawler guidance only; API authorization is the control.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
