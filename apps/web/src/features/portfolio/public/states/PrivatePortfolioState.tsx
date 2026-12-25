import Link from "next/link";
import { Lock } from "lucide-react";
export function PrivatePortfolioState() {
  return (
    <main id="main-content" className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <span className="rounded-2xl bg-pill p-4 text-primary"><Lock size={28} /></span>
      <h1 className="mt-4 font-display text-2xl font-bold">This portfolio is private</h1>
      <p className="mt-2 text-sm text-muted">The developer has limited visibility. Ask them for a shared link.</p>
      <Link href="/" className="mt-5 rounded-[10px] bg-primary-filled px-5 py-2.5 font-semibold text-white">Explore Aptiverse</Link>
    </main>
  );
}
