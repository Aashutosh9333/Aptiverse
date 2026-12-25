"use client";
import { useMemo } from "react";
import { researchCollectionsApi } from "../services/researchCollections.api";
import { useResearchStore } from "../store/research-ui.store";
import { buildCollectionTree } from "../utils/buildCollectionTree";
export function useResearchCollections() {
  const collections = useResearchStore((s) => s.collections);
  const papers = useResearchStore((s) => s.papers);
  const tree = useMemo(() => buildCollectionTree(collections), [collections]);
  const countFor = (id: string) => papers.filter((p) => p.collectionIds.includes(id)).length;
  return { collections, tree, countFor, endpoint: researchCollectionsApi.endpoints.list };
}
