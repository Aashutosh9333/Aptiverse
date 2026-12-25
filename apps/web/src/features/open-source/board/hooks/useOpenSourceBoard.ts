"use client";
import { useMemo, useState } from "react";
import { useMockStore } from "@/lib/mock/store";
import { tasks } from "../data/tasks.mock";
import type { BoardTab, SourceFilter } from "../types/board.types";
import { filterTasks } from "../utils/filterTasks";

/**
 * All P08 Open Source Board state: tab, search/chip/source filtering,
 * list/grid view and the GitHub banner. Contributions, saved tasks and
 * reviews come from the mock store.
 */
export function useOpenSourceBoard() {
  const [tab, setTab] = useState<BoardTab>("Discover Tasks");
  const store = useMockStore();
  const [query, setQuery] = useState("");
  const [chip, setChip] = useState("All Tasks");
  const [source, setSource] = useState<SourceFilter>("All Opportunities");
  const [grid, setGrid] = useState(false);
  const [banner, setBanner] = useState(true);

  const filtered = useMemo(
    () => filterTasks(tasks, { query, chip, source }),
    [query, chip, source],
  );
  const recommended = useMemo(() => tasks.filter((t) => t.match), []);

  /** Empty-state "Clear filters": search, chip and source switch. */
  const clearFilters = () => {
    setQuery("");
    setChip("All Tasks");
    setSource("All Opportunities");
  };

  return {
    tab, setTab, store, query, setQuery, chip, setChip, source, setSource,
    grid, setGrid, banner, setBanner, filtered, recommended, clearFilters,
  };
}

export type OpenSourceBoardState = ReturnType<typeof useOpenSourceBoard>;
