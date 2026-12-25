"use client";
import { useMemo, useState } from "react";
import { useMockStore } from "@/lib/mock/store";
import { defaultFinderSources, resources } from "../data/resources.mock";
import type { Resource } from "../types/resource.types";
import { filterResources } from "../utils/filterResources";

/**
 * All P07 Resource Library state: tabs, finder, search/filter, grid/list,
 * preview drawer, and the demo collections / submit-resource tools backed
 * by the mock store.
 */
export function useResourceLibrary() {
  const [tab, setTab] = useState("Discover");
  const [mode, setMode] = useState("Library Search");
  const [finderQuery, setFinderQuery] = useState("");
  const [query, setQuery] = useState("");
  const [chip, setChip] = useState("All Topics");
  const [typeFilter, setTypeFilter] = useState("All Resources");
  const store = useMockStore();
  const saved = useMemo(() => new Set(store.savedResources), [store.savedResources]);
  const [collectionName, setCollectionName] = useState("");
  const [submitTitle, setSubmitTitle] = useState("");
  const [submitUrl, setSubmitUrl] = useState("");
  const [libMsg, setLibMsg] = useState("");
  const [grid, setGrid] = useState(true);
  const [preview, setPreview] = useState<Resource | null>(null);
  const [sources, setSources] = useState<Set<string>>(new Set(defaultFinderSources));

  const filtered = useMemo(
    () => filterResources(resources, { query, finderQuery, chip, typeFilter, tab, saved }),
    [query, finderQuery, chip, typeFilter, tab, saved],
  );

  const toggleSaved = (title: string) => store.toggleSavedResource(title);

  const toggleSource = (source: string) =>
    setSources((prev) => {
      const n = new Set(prev);
      if (n.has(source)) n.delete(source); else n.add(source);
      return n;
    });

  /** Sidebar "Clear All": type, topic and both search boxes. */
  const clearFilters = () => {
    setTypeFilter("All Resources");
    setChip("All Topics");
    setQuery("");
    setFinderQuery("");
  };

  /** Empty-state "Clear filters": clearFilters plus back to Discover tab. */
  const resetExplore = () => {
    setQuery("");
    setFinderQuery("");
    setChip("All Topics");
    setTypeFilter("All Resources");
    setTab("Discover");
  };

  const scrollToTools = () =>
    document.getElementById("lib-tools")?.scrollIntoView({ behavior: "smooth" });

  const createCollection = () => {
    if (collectionName.trim().length < 3) {
      setLibMsg("Collection name needs at least 3 characters.");
      return;
    }
    store.createCollection(collectionName.trim());
    setCollectionName("");
    setLibMsg("Collection created.");
  };

  const addSavedToFirstCollection = (title: string) => {
    const c = store.collections[0];
    if (c) {
      store.addToCollection(c.id, title);
      setLibMsg(`Added to ${c.name}.`);
    }
  };

  const submitResource = () => {
    if (submitTitle.trim().length < 3 || !/^https?:\/\//.test(submitUrl)) {
      setLibMsg("Enter a title and a valid http(s) URL.");
      return;
    }
    store.toggleSavedResource(submitTitle.trim());
    setLibMsg("Resource submitted to your saved list (demo moderation).");
    setSubmitTitle("");
    setSubmitUrl("");
  };

  return {
    tab, setTab, mode, setMode, finderQuery, setFinderQuery, query, setQuery,
    chip, setChip, typeFilter, setTypeFilter, store, saved,
    collectionName, setCollectionName, submitTitle, setSubmitTitle,
    submitUrl, setSubmitUrl, libMsg, grid, setGrid, preview, setPreview,
    sources, toggleSource, filtered, toggleSaved, clearFilters, resetExplore,
    scrollToTools, createCollection, addSavedToFirstCollection, submitResource,
  };
}

export type ResourceLibraryState = ReturnType<typeof useResourceLibrary>;
