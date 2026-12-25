"use client";
import Link from "next/link";
import { useEffect } from "react";

// Route error boundary: retry re-renders the segment (reset), home is the
// escape hatch. Error detail/digest is never shown to users.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Route error boundary", error.digest ?? error.name);
  }, [error]);
  return (
    <main id="main-content" className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-error-strong">Something went wrong</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">This page could not load</h1>
      <p className="mt-3 text-muted" role="alert">
        The problem may be temporary. Try again, or head back home — your saved work is not affected.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="rounded-[10px] bg-primary-filled px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">
          Try again
        </button>
        <Link href="/" className="rounded-[10px] border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface-subtle">
          Go home
        </Link>
      </div>
    </main>
  );
}
