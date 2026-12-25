"use client";
import { useState } from "react";
import { useMockStore } from "@/lib/mock/store";

/** Roadmap tab/accordion/search state + live demo progress from dual-mode store. */
export function useRoadmap() {
  const store = useMockStore();
  const [tab, setTab] = useState("Roadmap");
  const [open, setOpen] = useState<string | null>("05");
  const [query, setQuery] = useState("");
  const toggleModule = (n: string) => setOpen(open === n ? null : n);
  const toggleAll = () => setOpen(open ? null : "05");
  return { store, tab, setTab, open, toggleModule, toggleAll, query, setQuery };
}
