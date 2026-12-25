import Link from "next/link";
import { Share2 } from "lucide-react";
import { PublicPortfolioNavigation } from "./PublicPortfolioNavigation";

export function PublicPortfolioHeader({ handle, onShare, onContact }: {
  handle: string; onShare: () => void; onContact: () => void;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-display font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-filled text-white">A</span>
          Aptiverse <span className="font-normal text-muted">/ @{handle}</span>
        </Link>
        <PublicPortfolioNavigation />
        <button onClick={onShare} aria-label="Share portfolio" className="rounded-[10px] border border-border p-2.5 text-muted"><Share2 size={16} /></button>
        <button onClick={onContact} className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Contact</button>
      </div>
    </header>
  );
}
