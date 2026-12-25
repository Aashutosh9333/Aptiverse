"use client";
import { useMemo, useState } from "react";
import { courses } from "../data/catalogue.mock";

/** Catalogue tab/search/chip/saved/view state + filtered course list. */
export function useCatalogueFilters() {
  const [tab, setTab] = useState("All Courses");
  const [query, setQuery] = useState("");
  const [chip, setChip] = useState("All Topics");
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [grid, setGrid] = useState(true);

  const filtered = useMemo(() => courses.filter((c) => {
    const q = query.trim().toLowerCase();
    const matchQ = !q || `${c.title} ${c.category} ${c.desc}`.toLowerCase().includes(q);
    const matchChip = chip === "All Topics" || c.category === chip || (chip === "Full Stack" && ["Frontend", "Backend", "Database"].includes(c.category));
    const matchTab =
      tab === "All Courses" || tab === "Learning Paths" ? true :
      tab === "My Learning" ? c.enrolled !== undefined :
      tab === "Saved" ? saved.has(c.title) :
      false;
    return matchQ && matchChip && matchTab;
  }), [query, chip, tab, saved]);

  const toggleSave = (title: string) => setSaved((prev) => {
    const next = new Set(prev);
    if (next.has(title)) next.delete(title); else next.add(title);
    return next;
  });

  const clearFilters = () => { setQuery(""); setChip("All Topics"); setTab("All Courses"); };

  return { tab, setTab, query, setQuery, chip, setChip, saved, toggleSave, grid, setGrid, filtered, clearFilters };
}
