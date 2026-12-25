"use client";
import { smartFilterCounts } from "../../data/research.mock";
import { useResearchStore } from "../../store/research-ui.store";
import type { SmartFilter } from "../../types/research.types";
const items: Array<{ id: SmartFilter; label: string }> = [
  { id: "all", label: "All Papers" }, { id: "recent", label: "Recently Added" },
  { id: "unread", label: "Unread" }, { id: "queue", label: "Reading Queue" },
  { id: "reading", label: "Currently Reading" }, { id: "completed", label: "Completed" },
  { id: "favorites", label: "Favorites" }, { id: "archived", label: "Archived" },
];
export function SmartLibraryFilters() {
  const smartFilter = useResearchStore((s) => s.smartFilter);
  const view = useResearchStore((s) => s.view);
  const setSmartFilter = useResearchStore((s) => s.setSmartFilter);
  return (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const active = view === "library" && smartFilter === item.id;
        return (
          <li key={item.id}>
            <button type="button" onClick={() => setSmartFilter(item.id)} aria-current={active ? "page" : undefined}
              className={`flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-sm transition ${active
                ? "bg-pill font-semibold text-primary-strong" : "text-ink hover:bg-surface-subtle"}`}>
              <span>{item.label}</span>
              <span className={active ? "text-primary-strong" : "text-muted"}>{smartFilterCounts[item.id]}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
