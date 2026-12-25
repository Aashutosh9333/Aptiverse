import Link from "next/link";
import { SearchX } from "lucide-react";
export function PortfolioNotFound() {
  return (
    <main id="main-content" className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <span className="rounded-2xl bg-pill p-4 text-primary"><SearchX size={28} /></span>
      <h1 className="mt-4 font-display text-2xl font-bold">Portfolio not found</h1>
      <p className="mt-2 text-sm text-muted">No published portfolio exists for this username.</p>
      <Link href="/" className="mt-5 rounded-[10px] bg-primary-filled px-5 py-2.5 font-semibold text-white">Explore Aptiverse</Link>
    </main>
  );
}
