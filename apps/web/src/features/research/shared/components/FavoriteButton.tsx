"use client";
import { Star } from "lucide-react";
export function FavoriteButton({ favorite, onToggle, title }: { favorite: boolean; onToggle: () => void; title: string }) {
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); onToggle(); }}
      aria-label={favorite ? `Remove ${title} from favorites` : `Add ${title} to favorites`} aria-pressed={favorite}
      className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle">
      <Star aria-hidden className={`h-4 w-4 ${favorite ? "fill-primary text-primary" : ""}`} />
    </button>
  );
}
