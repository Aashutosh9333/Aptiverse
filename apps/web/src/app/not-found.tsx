import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main id="main-content" className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-muted">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">Page not found</h1>
      <p className="mt-3 text-muted">This page may have moved, or the link may be incorrect.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-[10px] bg-primary-filled px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">
          Go home
        </Link>
        <Link href="/search" className="rounded-[10px] border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle">
          Search Aptiverse
        </Link>
      </div>
    </main>
  );
}
