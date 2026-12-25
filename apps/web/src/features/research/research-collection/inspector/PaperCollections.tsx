"use client";
import { Folder } from "lucide-react";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchPaper } from "../../types/research.types";
export function PaperCollections({ paper }: { paper: ResearchPaper }) {
  const collections = useResearchStore((s) => s.collections);
  const openCollection = useResearchStore((s) => s.openCollection);
  const mine = collections.filter((c) => paper.collectionIds.includes(c.id));
  return (
    <section>
      <h3 className="font-display text-[15px] font-bold text-ink">Collections</h3>
      {mine.length ? (
        <ul className="mt-2 space-y-1">
          {mine.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => openCollection(c.id)}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-ink hover:bg-surface-subtle">
                <Folder aria-hidden className="h-4 w-4 text-muted" />{c.name}
                <span className="ml-auto text-xs capitalize text-muted">{c.visibility}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1.5 text-sm text-muted">Not in any collection yet. Use Collect above.</p>}
    </section>
  );
}
