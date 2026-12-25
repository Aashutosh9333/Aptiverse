import { tabs } from "../data/catalogue.mock";
export function CatalogueTabs({ tab, savedCount, onTab }: { tab: string; savedCount: number; onTab: (t: string) => void }) {
  return (
    <div className="mt-8 flex gap-1 overflow-x-auto border-b border-border">
            {tabs.map((t) => (
              <button key={t} onClick={() => onTab(t)}
                className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === t ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>
                {t}{t === "My Learning" ? " 6" : t === "Saved" ? ` ${savedCount}` : t === "Completed" ? " 4" : ""}
              </button>
            ))}
          </div>
  );
}
