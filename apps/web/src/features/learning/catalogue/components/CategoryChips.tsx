import { chips } from "../data/catalogue.mock";
export function CategoryChips({ chip, onChip }: { chip: string; onChip: (c: string) => void }) {
  return (
    <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {chips.map((c) => (
              <button key={c} onClick={() => onChip(c)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium ${chip === c ? "bg-pill text-primary-strong" : "border border-border bg-surface text-muted hover:text-ink"}`}>{c}</button>
            ))}
          </div>
  );
}
