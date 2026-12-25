import Link from "next/link";
import { EyeOff } from "lucide-react";
export function UnpublishedPortfolioState() {
  return (
    <main id="main-content" className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <span className="rounded-2xl bg-pill p-4 text-primary"><EyeOff size={28} /></span>
      <h1 className="mt-4 font-display text-2xl font-bold">Portfolio unpublished</h1>
      <p className="mt-2 text-sm text-muted">This portfolio is not currently published.</p>
      <Link href="/" className="mt-5 rounded-[10px] bg-primary-filled px-5 py-2.5 font-semibold text-white">Explore Aptiverse</Link>
    </main>
  );
}
